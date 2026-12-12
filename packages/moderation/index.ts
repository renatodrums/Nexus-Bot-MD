import { group, requireValue, participant, type Context } from '../core'
import { get, put, audit } from '../database'
const recent = new Map<string, { at: number; items: string[] }>()
export function detect(
  chat: string,
  user: string,
  text: string,
  cfg: Awaited<ReturnType<typeof group>>,
  now = Date.now()
) {
  const k = chat + '/' + user
  if (recent.size > 5000)
    for (const [id, r] of recent) if (now - r.at > 10000) recent.delete(id)
  let r = recent.get(k)
  if (!r || now - r.at > 10000) {
    r = { at: now, items: [] }
    recent.set(k, r)
  }
  r.items.push(text.slice(0, 120))
  r.items = r.items.slice(-8)
  if (
    cfg.antispam &&
    (r.items.length >= 7 ||
      r.items.filter((x) => x === text.slice(0, 120)).length >= 4)
  )
    return 'Mensajes repetidos o demasiado frecuentes'
  if (cfg.antilink && /https?:\/\/|chat\.whatsapp\.com\//i.test(text))
    return 'Enlace sujeto a revisión'
  if (
    cfg.words.some((w) =>
      text.toLocaleLowerCase().includes(w.toLocaleLowerCase())
    )
  )
    return 'Coincidencia con filtro del grupo'
  if (/(?:envíame|comparte).{0,30}(?:código sms|pin bancario)/i.test(text))
    return 'Posible estafa'
  return ''
}
export async function moderate(c: Context) {
  requireValue(c.meta, 'Este comando funciona en grupos autorizados.')
  const cfg = await group(c.chat),
    k = c.cmd
  if (k === 'reglas') return cfg.rules || 'El grupo todavía no tiene reglas.'
  if (k === 'configgrupo')
    return [
      '*Configuración del grupo*',
      'Bot ' + (cfg.authorized ? 'autorizado' : 'sin autorización'),
      'Antispam ' + (cfg.antispam ? 'activado' : 'desactivado'),
      'Revisión de enlaces ' + (cfg.antilink ? 'activada' : 'desactivada'),
      'Palabras filtradas · ' + (cfg.words.join(', ') || 'Ninguna'),
      '',
      '*Reglas*',
      cfg.rules || 'Aún no se han definido.',
      '',
      '*Bienvenida*',
      cfg.welcome || 'Desactivada',
      '',
      '*Despedida*',
      cfg.farewell || 'Desactivada'
    ].join('\n')
  if (k === 'admins')
    return c.meta.participants
      .filter((p) => p.admin)
      .map((p) => p.notify || p.id.split('@')[0])
      .join(', ')
  if (k === 'reportar') {
    requireValue(c.args, 'Escribe el motivo.')
    await audit(c.chat, 'incidencia', c.args.slice(0, 400))
    return 'Guardé tu reporte para que el propietario del bot lo revise.'
  }
  if (['warn', 'unwarn', 'warnings'].includes(k)) {
    const id = participant(c),
      scope = 'avisos:' + c.chat,
      n = await get(scope, id, 0)
    if (k === 'warnings') return 'Advertencias: ' + n
    const v = Math.max(0, n + (k === 'warn' ? 1 : -1))
    await put(scope, id, v)
    return 'Advertencias: ' + v
  }
  if (['kick', 'promote', 'demote', 'abrirgrupo', 'cerrargrupo'].includes(k)) {
    requireValue(
      c.botAdmin,
      'El bot necesita permisos de administrador para realizar esta acción.'
    )
    if (k.endsWith('grupo'))
      await c.sock.groupSettingUpdate(
        c.chat,
        k === 'abrirgrupo' ? 'not_announcement' : 'announcement'
      )
    else {
      const id = participant(c)
      requireValue(
        !c.meta.participants.some(
          (p) =>
            p.admin === 'superadmin' &&
            [p.id, p.lid, p.phoneNumber].includes(id)
        ),
        'La acción está protegida.'
      )
      const [result] = await c.sock.groupParticipantsUpdate(
        c.chat,
        [id],
        k === 'kick' ? 'remove' : k === 'promote' ? 'promote' : 'demote'
      )
      requireValue(
        String(result?.status) === '200',
        'WhatsApp rechazó la acción.'
      )
    }
    if (k === 'abrirgrupo') return 'Ya pueden escribir todos los integrantes del grupo.'
    if (k === 'cerrargrupo') return 'Ahora solo pueden escribir los administradores.'
    if (k === 'kick') return 'El participante salió del grupo.'
    return k === 'promote'
      ? 'El participante ya tiene permisos de administrador.'
      : 'El participante dejó de ser administrador.'
  }
  if (k === 'antilink' || k === 'antispam') {
    requireValue(['si', 'no'].includes(c.args), 'Para activar esta opción, escribe ' + c.prefix + k + ' si. Para desactivarla, escribe ' + c.prefix + k + ' no.')
    cfg[k] = c.args === 'si'
  } else if (k === 'filtro')
    cfg.words = c.args
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 40)
  else {
    requireValue(c.args, 'Escribe el texto o usa «quitar».')
    cfg[
      k === 'setreglas' ? 'rules' : k === 'bienvenida' ? 'welcome' : 'farewell'
    ] = c.args === 'quitar' ? '' : c.args.slice(0, 500)
  }
  await put('chats', c.chat, cfg)
  return 'Configuración guardada.'
}
