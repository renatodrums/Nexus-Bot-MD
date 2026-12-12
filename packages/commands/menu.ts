import { type Context, settings, permitted } from '../core'
import { get } from '../database'
import { blank, level } from '../economy'
import { commands } from './registry'
const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

export async function menu(c: Context) {
  const s = await settings(),
    list = commands.filter(
      (x) => permitted(x.role, c.owner, c.admin) && !s.disabled.includes(x.name)
    )
  const cats = [...new Set(list.map((x) => x.category))]
  if (c.args) {
    const input = normalize(c.args)
    const query = input.startsWith(s.prefix) ? input.slice(s.prefix.length) : input
    const category = list.filter((x) => normalize(x.category) === query)
    const exact = list.filter((x) => [x.name, ...x.aliases].includes(query))
    const results = category.length ? category : exact.length ? exact : list
      .filter((x) => normalize([x.name, ...x.aliases, x.category, x.help].join(' ')).includes(query))
      .slice(0, 12)
    return results.length
      ? results.map((x) => s.prefix + x.name + ' · ' + x.help).join('\n')
      : 'No encontré comandos disponibles para esa búsqueda. Categorías: ' + cats.join(', ')
  }
  const p = await get('perfiles:' + c.chat, c.user, blank())
  return (
    '╭━━〔 ' +
    s.name +
    ' 〕━━╮\n✦ Usuario: ' +
    c.name +
    '\n✦ Estado: conectado\n✦ Prefijo: ' +
    s.prefix +
    '\n✦ Nivel: ' +
    level(p.xp) +
    '\n✦ Versión: 1.0\n\n' +
    cats.map((x) => '❏ ' + x).join('\n') +
    '\n╰━━━━━━━━━━━━━━╯\nUsa ' +
    s.prefix +
    'ayuda seguido de un comando, alias o categoría.'
  )
}
