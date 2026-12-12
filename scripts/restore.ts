import { readFile } from 'node:fs/promises'
import { db, atomic } from '../packages/database'
const path = process.argv[2]
if (!path) throw Error('Indica el archivo JSON del respaldo.')
const data = JSON.parse(await readFile(path, 'utf8'))
if (
  data.version !== 1 ||
  !Array.isArray(data.entries) ||
  !Array.isArray(data.events) ||
  data.entries.some((e: { scope: string }) => e.scope === 'wa-auth')
)
  throw Error('Respaldo inválido.')
try {
  await atomic(async (tx) => {
    if ((await tx.entry.count()) || (await tx.event.count()))
      throw Error('Restaura en una base de datos vacía.')
    for (const { scope, key, value } of data.entries) {
      JSON.parse(value)
      await tx.entry.create({ data: { scope, key, value } })
    }
    for (const { scope, detail, kind, at } of data.events)
      await tx.event.create({ data: { scope, detail, kind, at: new Date(at) } })
  })
  console.log('Restauración completada. Vincula el dispositivo desde el panel.')
} finally {
  await db.$disconnect()
}
