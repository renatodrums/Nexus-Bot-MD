import { randomBytes, createHash } from 'node:crypto'
import {
  jidNormalizedUser,
  type WASocket,
  type WAMessage
} from '@whiskeysockets/baileys'
import { Connection } from '../../packages/whatsapp/connection'
import { registry } from '../../packages/commands/registry'
import {
  settings,
  group,
  permitted,
  UserError,
  type Context
} from '../../packages/core'
import {
  db,
  put,
  audit,
  atomic,
  get,
  firstDelivery
} from '../../packages/database'
import { detect } from '../../packages/moderation'
const seen = new Map<string, number>(),
  cool = new Map<string, number>()
function allow(map: Map<string, number>, key: string, ttl: number) {
  const now = Date.now()
  if ((map.get(key) || 0) > now) return false
  if (map.size > 8000) {
    for (const [k, v] of map) if (v <= now) map.delete(k)
    if (map.size > 8000) map.delete(map.keys().next().value!)
  }
  map.set(key, now + ttl)
  return true
}
export async function receive(
  sock: WASocket,
  msg: WAMessage,
  restart: () => Promise<void>
) {
  let chat = msg.key.remoteJid
  const id = msg.key.id
  if (
    !chat ||
    !id ||
    id.startsWith('4E585553') ||
    !/(?:@g\.us|@lid|@s\.whatsapp\.net)$/.test(chat)
  )
    return
  const self = !!msg.key.fromMe,
    own = jidNormalizedUser(sock.user?.id),
    ownLid = jidNormalizedUser(sock.user?.lid),
    inGroup = chat.endsWith('@g.us'),
    selfChat = self && [own, ownLid].includes(jidNormalizedUser(chat))
  let cfg = await group(chat)
  const alt = msg.key.remoteJidAlt
  if (
    !inGroup &&
    !cfg.authorized &&
    alt &&
    /^\d+@(lid|s\.whatsapp\.net)$/.test(alt)
  ) {
    const other = await group(alt)
    if (other.authorized) {
      chat = alt
      cfg = other
    }
  }
  if (!cfg.authorized && !selfChat) return
  const m = msg.message
  if (!m) return
  const text =
    m.conversation ||
    m.extendedTextMessage?.text ||
    m.imageMessage?.caption ||
    m.videoMessage?.caption ||
    ''
  if (!text || text.length > 4500 || !allow(seen, chat + '/' + id, 300000))
    return
  const participant = inGroup ? msg.key.participant : msg.key.remoteJid
  const alternate = inGroup ? msg.key.participantAlt : msg.key.remoteJidAlt
  const user = jidNormalizedUser(
    self
      ? own
      : [participant, alternate].find((v) => v?.endsWith('@s.whatsapp.net')) ||
          participant ||
          undefined
  )
  if (!user) return
  const s = await settings(),
    isCommand = text.startsWith(s.prefix)
  if (self && !isCommand) return
  if (!self && (s.maintenance || s.privateMode)) return
  const reason = inGroup && !self ? detect(chat, user, text, cfg) : ''
  if (!isCommand && !reason) return
  const [word] = text.slice(s.prefix.length).trim().split(/\s+/),
    cmd = isCommand ? registry.get(word.toLowerCase()) : undefined
  if (!cmd && !reason) return
  if (
    !(await firstDelivery(
      createHash('sha256')
        .update(chat + '/' + id)
        .digest('hex')
    ))
  )
    return
  const meta = inGroup ? await sock.groupMetadata(chat).catch((error: unknown) => {
    // El menú puede responder con los permisos básicos si WhatsApp no devuelve el grupo.
    if (cmd?.name !== 'menu' || reason) throw error
    return undefined
  }) : undefined
  const admins = meta?.participants.filter((p) => p.admin) || []
  const admin = admins.some((p) =>
      [p.id, p.lid, p.phoneNumber].some(
        (v) => !!v && jidNormalizedUser(v) === user
      )
    ),
    botAdmin = admins.some((p) =>
      [p.id, p.lid, p.phoneNumber].some(
        (v) => !!v && [own, ownLid].includes(jidNormalizedUser(v))
      )
    )
  const reply = async (text: string) => {
    await sock.sendMessage(chat, { text }, { quoted: msg })
  }
  if (reason && allow(cool, 'alert:' + chat + user, 30000)) {
    if (reason === 'Mensajes repetidos o demasiado frecuentes') {
      await atomic(async (tx) => {
        const scope = 'avisos:' + chat
        await put(scope, user, (await get(scope, user, 0, tx)) + 1, tx)
      })
    }
    await audit(chat, 'incidencia', reason)
    await sock.sendMessage(chat, {
      text:
        'Revisión solicitada a la administración. ' +
        reason +
        '. ' +
        admins.map((p) => '@' + p.id.split('@')[0]).join(' '),
      mentions: admins.map((p) => p.id)
    })
    return
  }
  if (
    !cmd ||
    s.disabled.includes(cmd.name) ||
    !allow(cool, chat + user + cmd.name, cmd.cooldown * 1000)
  )
    return
  if (!permitted(cmd.role, self, admin)) {
    await reply(cmd.role === 'admin'
      ? 'Necesitas permisos de administrador del grupo para usar este comando.'
      : 'Solo el propietario del bot puede usar este comando.')
    return
  }
  const target = m.extendedTextMessage?.contextInfo?.mentionedJid?.[0] || ''
  const c: Context = {
    sock,
    msg,
    chat,
    user,
    name: msg.pushName || 'Participante',
    text,
    target,
    owner: self,
    admin,
    botAdmin,
    meta,
    prefix: s.prefix,
    cmd: cmd.name,
    args: text.slice(s.prefix.length).trim().slice(word.length).trim(),
    reply,
    restart
  }
  try {
    const answer = await cmd.run(c)
    if (cmd.name !== 'borrardatos')
      await put('usuarios', user, { name: c.name })
    await audit(chat, 'comando', cmd.name)
    if (answer) await reply(answer)
  } catch (e) {
    if (!(e instanceof UserError)) await audit(chat, 'error', cmd.name)
    await reply(
      e instanceof UserError
        ? e.message
        : c.owner
          ? 'No pude completar la solicitud. Puedes revisar el error en el panel de control.'
          : 'No pude completar la solicitud. Si vuelve a pasar, avísale al propietario del bot.'
    )
  }
}
export function attachBot(conn: Connection) {
  const safe = async (fn: () => Promise<void>) => {
    try {
      await fn()
    } catch {
      await audit('sistema', 'error', 'Error al procesar evento').catch(
        () => {}
      )
    }
  }
  conn.on('socket', (sock: WASocket) => {
    const send = sock.sendMessage.bind(sock)
    sock.sendMessage = (chat, content, options) =>
      send(chat, content, {
        ...options,
        messageId: '4E585553' + randomBytes(10).toString('hex').toUpperCase()
      })
    let chain = Promise.resolve(),
      queued = 0
    sock.ev.on('messages.upsert', ({ type, messages }) => {
      if (type !== 'notify') return
      for (const msg of messages) {
        if (queued >= 64) break
        queued++
        chain = chain
          .then(() =>
            safe(async () => {
              if (conn.socket === sock)
                await receive(sock, msg, () => conn.restart())
            })
          )
          .finally(() => {
            queued--
          })
      }
    })
    sock.ev.on(
      'group-participants.update',
      (u) =>
        void safe(async () => {
          const cfg = await group(u.id)
          if (!cfg.authorized) return
          const text =
            u.action === 'add'
              ? cfg.welcome
              : u.action === 'remove'
                ? cfg.farewell
                : ''
          if (text) await sock.sendMessage(u.id, { text })
        })
    )
  })
  setInterval(
    () =>
      void safe(async () => {
        await db.receipt.deleteMany({
          where: { at: { lt: new Date(Date.now() - 7 * 86400000) } }
        })
      }),
    3600000
  ).unref()
  let running = false
  const timer = setInterval(async () => {
    if (running || conn.status !== 'Conectado') return
    running = true
    try {
      await safe(async () => {
        for (const row of await db.entry.findMany({
          where: { scope: 'recordatorios' }
        })) {
          const r = JSON.parse(row.value)
          if (r.at > Date.now()) continue
          const authorized =
            (await group(r.chat)).authorized ||
            jidNormalizedUser(conn.socket?.user?.id) === r.chat
          if (authorized)
            await conn.socket!.sendMessage(r.chat, { text: '⏱ ' + r.text })
          await db.entry.delete({
            where: { scope_key: { scope: row.scope, key: row.key } }
          })
        }
      })
    } finally {
      running = false
    }
  }, 3000)
  timer.unref()
}
