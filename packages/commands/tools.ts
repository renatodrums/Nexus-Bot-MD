import { type Context, requireValue, userScope } from '../core'
import { get, put, db, atomic } from '../database'
import { randomUUID } from 'node:crypto'
const esc = encodeURIComponent
async function json(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) })
  requireValue(res.ok, 'La fuente externa no encontró resultados.')
  return res.json()
}
export function calc(a: string) {
  const match = a.match(
    /^\s*(-?\d{1,12}(?:\.\d{1,8})?)\s*([+*/×÷-])\s*(-?\d{1,12}(?:\.\d{1,8})?)\s*$/
  )
  requireValue(match, 'Ejemplo: 12.5 × 3')
  const x = Number(match[1]),
    y = Number(match[3])
  const n =
    match[2] === '+'
      ? x + y
      : match[2] === '-'
        ? x - y
        : ['*', '×'].includes(match[2])
          ? x * y
          : x / y
  requireValue(Number.isFinite(n), 'Resultado indefinido.')
  return String(n)
}
export async function utility(c: Context) {
  const k = c.cmd,
    a = c.args.slice(0, 400),
    s = userScope(c)
  if (k === 'calculadora') return calc(a)
  if (k === 'unidades') {
    const [v, from, to] = a.split(/\s+/),
      units: Record<string, [string, number]> = {
        m: ['l', 1],
        km: ['l', 1000],
        cm: ['l', 0.01],
        g: ['m', 1],
        kg: ['m', 1000],
        s: ['t', 1],
        min: ['t', 60],
        h: ['t', 3600]
      }
    requireValue(
      Number.isFinite(Number(v)) &&
        units[from] &&
        units[to] &&
        units[from][0] === units[to][0],
      'Ejemplo: 2 km m'
    )
    return (Number(v) * units[from][1]) / units[to][1] + ' ' + to
  }
  if (k === 'notas') {
    requireValue(!c.meta, 'Usa tus notas en privado.')
    let notes = await get<string[]>(s, 'notes', [])
    if (a === 'borrar') notes = []
    else if (a) notes = [...notes, a].slice(-30)
    await put(s, 'notes', notes)
    return notes.join('\n') || 'Sin notas.'
  }
  if (k === 'borrardatos') {
    requireValue(
      a === 'confirmar',
      'Esto eliminará tus perfiles, notas, memoria, partidas y recordatorios. Para confirmar, escribe ' + c.prefix + 'borrardatos confirmar.'
    )
    requireValue(!c.meta, 'Solicita la eliminación en privado.')
    await atomic(async (tx) => {
      await tx.entry.deleteMany({
        where: {
          OR: [
            { scope: { startsWith: 'persona:', endsWith: ':' + c.user } },
            { scope: 'consent:' + c.user },
            { scope: { startsWith: 'perfiles:' }, key: c.user },
            { scope: { startsWith: 'avisos:' }, key: c.user },
            { scope: 'usuarios', key: c.user }
          ]
        }
      })
      for (const row of await tx.entry.findMany({
        where: {
          OR: [
            { scope: 'recordatorios' },
            { scope: { startsWith: 'ofertas:' } },
            { scope: { startsWith: 'partidas:' } }
          ]
        }
      })) {
        const d = JSON.parse(row.value)
        if (
          row.key === c.user ||
          d?.by === c.user ||
          d?.user === c.user ||
          d?.players?.includes(c.user)
        )
          await tx.entry.delete({
            where: { scope_key: { scope: row.scope, key: row.key } }
          })
      }
    })
    return 'Tus datos de uso fueron eliminados.'
  }
  if (k === 'temporizador' || k === 'recordatorio') {
    const m = a.match(/^(\d+)(s|min|h)\s*(.*)$/)
    requireValue(m, 'Indica cuándo quieres recibir el aviso. Por ejemplo, escribe ' + c.prefix + k + ' 15min revisar el horno.')
    const ms = Number(m[1]) * ({ s: 1000, min: 60000, h: 3600000 }[m[2]] || 0)
    requireValue(
      ms >= 1000 && ms <= 604800000,
      'El plazo debe estar entre un segundo y una semana.'
    )
    await put('recordatorios', randomUUID(), {
      chat: c.chat,
      user: c.user,
      at: Date.now() + ms,
      text: m[3] || 'Tiempo cumplido.'
    })
    return 'Recordatorio guardado.'
  }
  if (k === 'encuesta') {
    const [name, ...values] = a
      .split('|')
      .map((v) => v.trim())
      .filter(Boolean)
    requireValue(
      name && values.length >= 2 && values.length <= 10,
      'Separa la pregunta y las opciones con |.\nEjemplo · ' + c.prefix + 'encuesta ¿Cuándo jugamos? | Hoy | Mañana'
    )
    await c.sock.sendMessage(c.chat, {
      poll: { name, values, selectableCount: 1 }
    })
    return
  }
  requireValue(a, 'Escribe un término de búsqueda.')
  if (k === 'diccionario') {
    const link = 'https://es.wiktionary.org/wiki/' + esc(a)
    try {
      const body = await json(
        'https://es.wiktionary.org/api/rest_v1/page/summary/' + esc(a)
      )
      if (body.extract) return String(body.extract).slice(0, 1000) + '\n' + link
    } catch {}
    return 'Consulta la definición en el DLE: https://dle.rae.es/' + esc(a)
  }
  if (k === 'pais') {
    const countries=(await import('world-countries')).default
    const normalize=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    const term=normalize(a)
    const p=countries.find(country=>[country.cca2,country.cca3,country.name.common,country.translations.spa?.common,country.translations.spa?.official].some(v=>v&&normalize(v)===term))
    requireValue(p,'País desconocido.')
    return (p.translations.spa?.common||p.name.common)+' · Capital: '+(p.capital.join(', ')||'Sin capital registrada')+' · Superficie: '+p.area.toLocaleString('es')+' km².'
  }
  const geo = await json(
    'https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=' +
      esc(a)
  )
  const city = geo.results?.[0]
  requireValue(city, 'Localidad desconocida.')
  const w = await json(
    'https://api.open-meteo.com/v1/forecast?current=temperature_2m,wind_speed_10m&latitude=' +
      city.latitude +
      '&longitude=' +
      city.longitude
  )
  return (
    city.name +
    ' · ' +
    w.current.temperature_2m +
    ' °C · Viento ' +
    w.current.wind_speed_10m +
    ' km/h (Open-Meteo).'
  )
}
