import { describe, expect, it, vi } from 'vitest'
import { Readable } from 'node:stream'
import sharp from 'sharp'
import type { Context } from '../packages/core'
const local = vi.hoisted(() => ({ bytes: Buffer.alloc(0) as Buffer }))
vi.mock('@whiskeysockets/baileys', async (original) => ({
  ...(await original<typeof import('@whiskeysockets/baileys')>()),
  downloadMediaMessage: async () => Readable.from([local.bytes])
}))
import { media } from '../packages/media'

function mockContext(cmd: string, message: object) {
  const sendMessage = vi.fn(
    async (_chat: string, _payload: Record<string, Buffer>) => ({})
  )
  return {
    ctx: {
      cmd,
      chat: '1010@g.us',
      user: '222@s.whatsapp.net',
      args: 'Hola',
      msg: { message },
      sock: { sendMessage }
    } as unknown as Context,
    sendMessage
  }
}
describe('Archivos locales con transporte simulado', () => {
  it('usa Sharp y escribe metadatos de sticker en un WebP legible', async () => {
    local.bytes = await sharp({
      create: { width: 64, height: 64, channels: 4, background: '#b5a0ff' }
    })
      .png()
      .toBuffer()
    const { ctx, sendMessage } = mockContext('sticker', {
      imageMessage: { mimetype: 'image/png', fileLength: local.bytes.length }
    })
    await media(ctx)
    const b = sendMessage.mock.calls[0][1].sticker
    expect(b.includes(Buffer.from('sticker-pack-publisher'))).toBe(true)
    expect((await sharp(b).metadata()).width).toBe(512)
  })
  it('convierte una muestra WAV sintética a MP3 con FFmpeg', async () => {
    const n = 8000,
      buf = Buffer.alloc(44 + 2 * n)
    buf.write('RIFF')
    buf.writeUInt32LE(buf.length - 8, 4)
    buf.write('WAVEfmt ', 8)
    buf.writeUInt32LE(16, 16)
    buf.writeUInt16LE(1, 20)
    buf.writeUInt16LE(1, 22)
    buf.writeUInt32LE(n, 24)
    buf.writeUInt32LE(n * 2, 28)
    buf.writeUInt16LE(2, 32)
    buf.writeUInt16LE(16, 34)
    buf.write('data', 36)
    buf.writeUInt32LE(n * 2, 40)
    local.bytes = buf
    const { ctx, sendMessage } = mockContext('audio', {
      audioMessage: { mimetype: 'audio/wav', fileLength: buf.length }
    })
    await media(ctx)
    expect(sendMessage.mock.calls[0][1].audio.subarray(0, 3).toString()).toBe(
      'ID3'
    )
  })
  it('rechaza archivos de visualización única antes de descargarlos', async () => {
    const { ctx, sendMessage } = mockContext('sticker', {
      viewOnceMessage: { message: { imageMessage: { viewOnce: true } } }
    })
    await expect(media(ctx)).rejects.toThrow()
    expect(sendMessage).not.toHaveBeenCalled()
  })
})
