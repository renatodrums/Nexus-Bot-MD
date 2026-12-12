import { atomic, get, put, db } from '../database'
import { type Context, participant, requireValue } from '../core'
export const catalog = [
  { id: 'lira', name: 'Lira · Cartógrafa lunar', cost: 50, rarity: 'Común' },
  {
    id: 'orbe',
    name: 'Orbe · Guardián de mareas',
    cost: 120,
    rarity: 'Especial'
  },
  { id: 'vega', name: 'Vega · Piloto del eclipse', cost: 240, rarity: 'Épica' }
]
export const blank = () => ({
  coins: 0,
  xp: 0,
  daily: '',
  event: '',
  worked: 0,
  items: [] as string[],
  favorite: '',
  equipped: ''
})
export const level = (xp: number) => 1 + Math.floor(Math.sqrt(xp / 30))
export async function economy(c: Context) {
  const scope = 'perfiles:' + c.chat,
    k = c.cmd
  if (k === 'tienda' || k === 'personajes')
    return catalog
      .map(
        (x) => x.id + ' · ' + x.name + ' · ' + x.rarity + ' · ' + x.cost + ' NC'
      )
      .join('\n')
  if (k === 'personaje')
    return (
      catalog.find((x) => x.id === c.args)?.name ||
      'Elige un personaje de #personajes.'
    )
  if (k === 'ranking' || k === 'colecciones') {
    const rows = await db.entry.findMany({ where: { scope } })
    return (
      rows
        .map((r) => ({
          id: r.key.split('@')[0],
          p: JSON.parse(r.value) as ReturnType<typeof blank>
        }))
        .sort((a, b) =>
          k === 'ranking'
            ? b.p.coins - a.p.coins
            : b.p.items.length - a.p.items.length
        )
        .slice(0, 10)
        .map(
          (x, i) =>
            i +
            1 +
            '. ' +
            x.id +
            ' · ' +
            (k === 'ranking'
              ? x.p.coins + ' NC'
              : x.p.items.length + ' personajes')
        )
        .join('\n') || 'Todavía no hay perfiles.'
    )
  }
  return atomic(async (tx) => {
    const p = await get(scope, c.user, blank(), tx),
      today = new Date().toISOString().slice(0, 10)
    if (k === 'evento') {
      const friday = new Date().getUTCDay() === 5
      requireValue(
        friday,
        'El encuentro de cartógrafos se celebra cada viernes (UTC).'
      )
      requireValue(
        p.event !== today,
        'Ya recogiste el personaje del evento de hoy.'
      )
      p.event = today
      p.items.push('orbe')
      p.xp += 15
    } else if (k === 'daily') {
      requireValue(p.daily !== today, 'Ya recibiste la recompensa de hoy.')
      p.daily = today
      p.coins += 30
      p.xp += 10
      if (!p.items.includes('lira')) p.items.push('lira')
    } else if (k === 'trabajar') {
      requireValue(Date.now() - p.worked >= 60000, 'Vuelve en un minuto.')
      p.worked = Date.now()
      p.coins += 10
      p.xp += 3
    } else if (k === 'comprar') {
      const item = catalog.find((i) => i.id === c.args)
      requireValue(item, 'Consulta la tienda.')
      requireValue(p.coins >= item.cost, 'Saldo insuficiente.')
      p.coins -= item.cost
      p.items.push(item.id)
    } else if (k === 'transferir') {
      const id = participant(c),
        n = Number(c.args.split(/\s+/).find((s) => /^\d+$/.test(s)))
      requireValue(
        id !== c.user && Number.isSafeInteger(n) && n > 0 && p.coins >= n,
        'Indica una cantidad disponible y menciona a otra persona.'
      )
      const other = await get(scope, id, blank(), tx)
      other.coins += n
      p.coins -= n
      await put(scope, id, other, tx)
    } else if (k === 'equipar' || k === 'favorito') {
      requireValue(
        p.items.includes(c.args),
        'El personaje debe estar en tu álbum.'
      )
      p[k === 'equipar' ? 'equipped' : 'favorite'] = c.args
    } else if (k === 'intercambiar') {
      const trades = 'ofertas:' + c.chat
      if (c.args === 'aceptar') {
        const t = await get(
          trades,
          c.user,
          null as null | {
            by: string
            give: string
            want: string
            expires: number
          },
          tx
        )
        requireValue(
          t && t.expires > Date.now(),
          'No tienes una oferta vigente.'
        )
        const other = await get(scope, t.by, blank(), tx)
        requireValue(
          p.items.includes(t.want) && other.items.includes(t.give),
          'El inventario cambió.'
        )
        p.items.splice(p.items.indexOf(t.want), 1, t.give)
        other.items.splice(other.items.indexOf(t.give), 1, t.want)
        await put(scope, t.by, other, tx)
        await tx.entry.delete({
          where: { scope_key: { scope: trades, key: c.user } }
        })
      } else {
        const id = participant(c),
          [give, want] = c.args.split(/\s+/)
        requireValue(
          id !== c.user &&
            p.items.includes(give) &&
            catalog.some((i) => i.id === want),
          'Usa #intercambiar ofrecido solicitado @persona.'
        )
        await put(
          trades,
          id,
          { by: c.user, give, want, expires: Date.now() + 300000 },
          tx
        )
        return 'Oferta válida por 5 minutos. La persona mencionada puede usar #intercambiar aceptar.'
      }
    } else if (['inventario', 'album', 'coleccion'].includes(k))
      return p.items.join(', ') || 'Álbum vacío.'
    else if (k === 'misiones')
      return 'Reclama la misión diaria con #daily. Recibirás 30 NC, 10 XP y a Lira si falta en tu álbum.'
    else if (k === 'logros')
      return [
        p.xp >= 10 ? 'Primer viaje' : 'Primer viaje pendiente',
        p.items.length >= 3 ? 'Coleccionista' : 'Coleccionista pendiente'
      ].join(' · ')
    await put(scope, c.user, p, tx)
    return (
      c.name +
      ' · ' +
      p.coins +
      ' Nexus Coins · ' +
      p.xp +
      ' XP · Nivel ' +
      level(p.xp) +
      (p.equipped ? ' · ' + p.equipped : '') +
      (p.favorite ? ' · Favorito: ' + p.favorite : '')
    )
  })
}
