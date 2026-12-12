import { type Context, settings, permitted } from '../core'
import { get } from '../database'
import { blank, level } from '../economy'
import { commands } from './registry'

const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()

export async function menu(c: Context) {
  const s = await settings()
  const list = commands.filter(
    (x) => permitted(x.role, c.owner, c.admin) && !s.disabled.includes(x.name)
  )
  const categories = [...new Set(list.map((x) => x.category))]
  const example = s.prefix + 'ayuda ' + (categories.includes('Minijuegos') ? 'Minijuegos' : categories[0])
  if (c.args) {
    const query = normalize(c.args.startsWith(s.prefix) ? c.args.slice(s.prefix.length) : c.args)
    const category = list.filter((x) => normalize(x.category) === query)
    const exact = list.find((x) => [x.name, ...x.aliases].includes(query))
    if (exact && !category.length) {
      const aliases = exact.aliases.map((alias) => s.prefix + alias)
      return [
        '*' + exact.category + '*',
        s.prefix + exact.name + ' · ' + exact.help,
        aliases.length ? 'También puedes escribir ' + aliases.join(' o ') + '.' : ''
      ].filter(Boolean).join('\n')
    }
    const results = category.length ? category : list.filter((x) =>
      normalize([x.name, ...x.aliases, x.category, x.help].join(' ')).includes(query)
    ).slice(0, 12)
    if (!results.length)
      return 'No encontré comandos disponibles para esa búsqueda.\nPrueba con ' + example + ' o escribe ' + s.prefix + 'menu para ver las categorías.'
    const title = category.length ? category[0].category : 'Resultados de la búsqueda'
    return '*' + title + '*\n\n' + results.map((x) =>
      '• ' + s.prefix + x.name + ' · ' + x.help
    ).join('\n')
  }

  const profile = await get('perfiles:' + c.chat, c.user, blank())
  return [
    '*' + s.name + '* · v1.0',
    '¡Hola, ' + c.name + '! Estás en el nivel ' + level(profile.xp) + '.',
    '🟢 Conectado · Prefijo ' + s.prefix,
    '',
    '*¿Qué quieres hacer?*',
    ...categories.map((category) => '• ' + category),
    '',
    'Para ver los comandos de una categoría, escribe por ejemplo',
    example
  ].join('\n')
}
