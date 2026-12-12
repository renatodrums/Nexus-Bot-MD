import { searchImage } from './search'
import { stickerMetadata } from './sticker'
import sharp from 'sharp'
import QRCode from 'qrcode'
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { downloadMediaMessage, getContentType } from '@whiskeysockets/baileys'
import { type Context, requireValue, userScope } from '../core'
import { get, put } from '../database'
const exec = promisify(execFile),
  max = 8 * 1024 * 1024
sharp.cache({ memory: 24 })
sharp.concurrency(1)
export async function attachment(c: Context) {
  const root = c.msg.message,
    ctx = root?.extendedTextMessage?.contextInfo
  const m = ctx?.quotedMessage || root
  requireValue(m, 'Adjunta un archivo propio o responde a él.')
  const type = getContentType(m)
  requireValue(
    type &&
      [
        'imageMessage',
        'videoMessage',
        'audioMessage',
        'stickerMessage'
      ].includes(type),
    'Adjunta una imagen, audio, video o sticker normal.'
  )
  const info = m[type] as {
    fileLength?: unknown
    viewOnce?: boolean
    mimetype?: string
    seconds?: number
  }
  requireValue(
    !info.viewOnce && Number(info.fileLength || 0) <= max,
    'Este archivo no se puede procesar.'
  )
  const source = ctx?.quotedMessage
    ? {
        key: {
          remoteJid: c.chat,
          id: ctx.stanzaId,
          participant: ctx.participant
        },
        message: m
      }
    : c.msg
  const stream = await downloadMediaMessage(source, 'stream', {
    options: { signal: AbortSignal.timeout(20000) }
  })
  const chunks: Buffer[] = []
  let size = 0
  try {
    for await (const chunk of stream) {
      size += chunk.length
      requireValue(size <= max, 'El archivo supera 8 MB.')
      chunks.push(Buffer.from(chunk))
    }
  } finally {
    stream.destroy()
  }
  return {
    data: Buffer.concat(chunks),
    type,
    mime: info.mimetype || '',
    seconds: Number(info.seconds || 0)
  }
}
async function transcode(input: Buffer, ext: string, args: string[]) {
  const dir = await mkdtemp(join(tmpdir(), 'nexus-'))
  try {
    await writeFile(join(dir, 'input'), input)
    await exec(
      'ffmpeg',
      [
        '-nostdin',
        '-v',
        'error',
        '-protocol_whitelist',
        'file,pipe',
        '-format_whitelist',
        'mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,ogg,mp3,wav,image2,webp_pipe,gif,png_pipe,jpeg_pipe,aac',
        '-threads',
        '1',
        '-i',
        'input',
        '-threads',
        '1',
        '-filter_threads',
        '1',
        ...args,
        '-fs',
        '8000000',
        'out.' + ext
      ],
      { cwd: dir, timeout: 25000, maxBuffer: 8192 }
    )
    return await readFile(join(dir, 'out.' + ext))
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
const xml = (s: string) => s.replace(/[<>&"']/g, '')
let busy = false
export async function media(c: Context) {
  const k = c.cmd,
    scope = userScope(c)
  if (k === 'setpack' || k === 'setautor') {
    requireValue(
      c.args.length > 0 && c.args.length <= 60,
      'Escribe hasta 60 caracteres.'
    )
    await put(scope, k, c.args)
    return 'Preferencia guardada.'
  }
  if (k === 'buscarimagen') return searchImage(c.args)
  if (k === 'qr') {
    requireValue(
      c.args && c.args.length < 1000,
      'Escribe hasta 999 caracteres.'
    )
    await c.sock.sendMessage(c.chat, { image: await QRCode.toBuffer(c.args) })
    return
  }
  requireValue(
    !busy,
    'Hay una conversión en curso. Intenta de nuevo en unos segundos.'
  )
  busy = true
  try {
    let sticker: Buffer
    if (k === 'sticktexto' || k === 'emojimix') {
      requireValue(
        c.args && [...c.args].length <= 48,
        'Escribe hasta 48 caracteres.'
      )
      const lines = xml(c.args).match(/.{1,12}/gu) || []
      sticker = await sharp(
        Buffer.from(
          '<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect width="512" height="512" rx="90" fill="#36246a"/>' +
            lines
              .map(
                (v, i) =>
                  '<text x="256" y="' +
                  (170 + 60 * i) +
                  '" text-anchor="middle" fill="white" font-family="sans-serif" font-size="48">' +
                  v +
                  '</text>'
              )
              .join('') +
            '</svg>'
        )
      )
        .webp()
        .toBuffer()
    } else {
      const f = await attachment(c)
      if (k === 'sticker') {
        requireValue(
          f.type === 'imageMessage' || f.type === 'videoMessage',
          'Usa una imagen o video.'
        )
        sticker =
          f.type === 'videoMessage'
            ? await transcode(f.data, 'webp', [
                '-t',
                '6',
                '-an',
                '-vf',
                'fps=10,scale=320:320:force_original_aspect_ratio=decrease,pad=320:320:(ow-iw)/2:(oh-ih)/2',
                '-loop',
                '0'
              ])
            : await sharp(f.data, { limitInputPixels: 18000000 })
                .resize(512, 512, { fit: 'contain', background: '#00000000' })
                .webp()
                .toBuffer()
      } else if (
        ['toimg', 'convertir', 'comprimir'].includes(k) &&
        ['stickerMessage', 'imageMessage'].includes(f.type)
      ) {
        await c.sock.sendMessage(c.chat, {
          image: await sharp(f.data, { limitInputPixels: 18000000 })
            .resize({ width: 1280, withoutEnlargement: true })
            .jpeg({ quality: k === 'comprimir' ? 55 : 86 })
            .toBuffer()
        })
        return
      } else if (k === 'audio' || k === 'mp3') {
        await c.sock.sendMessage(c.chat, {
          audio: await transcode(f.data, 'mp3', [
            '-t',
            '120',
            '-vn',
            '-b:a',
            '96k'
          ]),
          mimetype: 'audio/mpeg'
        })
        return
      } else {
        const source =
          f.type === 'stickerMessage'
            ? await sharp(f.data, {
                animated: true,
                limitInputPixels: 18000000
              })
                .gif()
                .toBuffer()
            : f.data
        await c.sock.sendMessage(c.chat, {
          video: await transcode(source, 'mp4', [
            '-t',
            '30',
            '-vf',
            'scale=trunc(min(640\\,iw)/2)*2:-2',
            '-pix_fmt',
            'yuv420p',
            '-movflags',
            'faststart'
          ]),
          gifPlayback: k === 'togif'
        })
        return
      }
    }
    const pack = await get(scope, 'setpack', 'Nexus'),
      author = await get(scope, 'setautor', 'Nexus')
    const dimensions = await sharp(sticker).metadata()
    sticker = stickerMetadata(
      sticker,
      pack,
      author,
      dimensions.width!,
      dimensions.pageHeight || dimensions.height!
    )
    requireValue(
      sticker.length <= 500000,
      'El sticker pesa demasiado. Usa un video más corto o una imagen más sencilla.'
    )
    await c.sock.sendMessage(c.chat, { sticker })
  } finally {
    busy = false
  }
}
