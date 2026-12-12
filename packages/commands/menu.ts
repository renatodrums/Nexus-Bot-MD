import { type Context, settings, permitted } from '../core'
import { get } from '../database'
import { blank, level } from '../economy'
import { commands } from './registry'
export async function menu(c: Context) {
  const s = await settings(),
    list = commands.filter(
      (x) => permitted(x.role, c.owner, c.admin) && !s.disabled.includes(x.name)
    )
  const cats = [...new Set(list.map((x) => x.category))]
  if (c.args) {
    const found = list.filter(
      (x) => x.category.toLocaleLowerCase() === c.args.toLocaleLowerCase()
    )
    return (
      found.map((x) => s.prefix + x.name + ' · ' + x.help).join('\n') ||
      'Categorías: ' + cats.join(', ')
    )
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
    'menu y el nombre de la categoría.'
  )
}
