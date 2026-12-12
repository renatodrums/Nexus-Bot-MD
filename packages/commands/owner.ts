import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { type Context, settings, updateSettings, requireValue } from '../core'
import { get, db } from '../database'
import { registry } from './registry'
import { attachment } from '../media'
import sharp from 'sharp'
export async function backup() {
  const entries = await db.entry.findMany({
    where: { scope: { not: 'wa-auth' } }
  })
  return {
    version: 1,
    created: new Date().toISOString(),
    entries,
    events: await db.event.findMany()
  }
}
export async function owner(c: Context) {
  const k = c.cmd,
    s = await settings()
  if (k === 'ping')
    return (
      'Pong · ' +
      Math.max(0, Date.now() - Number(c.msg.messageTimestamp) * 1000) +
      ' ms desde el envío.'
    )
  if (k === 'uptime' || k === 'estado')
    return 'Conectado · ' + Math.floor(process.uptime()) + ' s activo.'
  if (k === 'usuarios' || k === 'grupos') {
    const rows = await db.entry.findMany({
      where: { scope: k === 'usuarios' ? 'usuarios' : 'chats' }
    })
    return k === 'usuarios'
      ? 'Usuarios registrados: ' + rows.length
      : 'Grupos autorizados: ' +
          rows.filter(
            (r) => r.key.endsWith('@g.us') && JSON.parse(r.value).authorized
          ).length
  }
  if (k === 'estadisticas')
    return (
      'Comandos ejecutados: ' +
      (await db.event.count({ where: { kind: 'comando' } }))
    )
  if (k === 'backup') {
    requireValue(
      [c.sock.user?.id, c.sock.user?.lid].some(
        (id) => id && jidNormalizedUser(id) === jidNormalizedUser(c.chat)
      ),
      'Solicita la copia en tu chat contigo mismo.'
    )
    await c.sock.sendMessage(c.chat, {
      document: Buffer.from(JSON.stringify(await backup())),
      mimetype: 'application/json',
      fileName: 'nexus-datos.json'
    })
    return
  }
  if (k === 'reiniciar') {
    await c.reply('Reiniciando la conexión.')
    await c.restart()
    return
  }
  if (k === 'setfoto') {
    const f = await attachment(c)
    requireValue(f.type === 'imageMessage', 'Adjunta una imagen.')
    await c.sock.updateProfilePicture(
      c.sock.user!.id,
      await sharp(f.data, { limitInputPixels: 18000000 })
        .resize(640, 640)
        .jpeg()
        .toBuffer()
    )
    return 'Foto actualizada.'
  }
  if (k === 'setnombre') {
    requireValue(
      c.args.length >= 1 && c.args.length <= 40,
      'Usa entre 1 y 40 caracteres.'
    )
    await c.sock.updateProfileName(c.args)
    await updateSettings({ name: c.args })
  }
  if (k === 'setprefijo') {
    requireValue(/^\S{1,3}$/.test(c.args), 'Usa entre 1 y 3 caracteres.')
    await updateSettings({ prefix: c.args })
  }
  if (k === 'modoprivado' || k === 'modopublico')
    await updateSettings({ privateMode: k === 'modoprivado' })
  if (k === 'mantenimiento') {
    requireValue(['si', 'no'].includes(c.args), 'Usa si o no.')
    await updateSettings({ maintenance: c.args === 'si' })
  }
  if (k.endsWith('comando')) {
    const cmd = registry.get(c.args)
    requireValue(
      cmd && cmd.role !== 'propietario',
      'Elige un comando disponible.'
    )
    await updateSettings({
      disabled:
        k === 'activarcomando'
          ? s.disabled.filter((v) => v !== cmd.name)
          : [...new Set([...s.disabled, cmd.name])]
    })
  }
  return 'Configuración actualizada.'
}
