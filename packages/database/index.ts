import { PrismaClient, Prisma } from '@prisma/client'
import { resolve } from 'node:path'
process.env.DATABASE_URL ||= 'file:' + resolve('data/nexus.db')
export const db = new PrismaClient()
type Client = Pick<Prisma.TransactionClient, 'entry'>
export async function get<T>(
  scope: string,
  key: string,
  fallback: T,
  c: Client = db
): Promise<T> {
  const row = await c.entry.findUnique({ where: { scope_key: { scope, key } } })
  return row ? JSON.parse(row.value) : fallback
}
export async function put(
  scope: string,
  key: string,
  data: unknown,
  c: Client = db
) {
  const value = JSON.stringify(data)
  await c.entry.upsert({
    where: { scope_key: { scope, key } },
    create: { scope, key, value },
    update: { value }
  })
}
export function audit(scope: string, kind: string, detail: string) {
  return db.event.create({ data: { scope, kind, detail } })
}
export async function atomic<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  for (let i = 0; ; i++)
    try {
      return await db.$transaction(fn, { isolationLevel: 'Serializable' })
    } catch (e) {
      if (
        !(e instanceof Prisma.PrismaClientKnownRequestError) ||
        e.code !== 'P2034' ||
        i >= 3
      )
        throw e
    }
}

export async function firstDelivery(id: string) {
  try {
    await db.receipt.create({ data: { id } })
    return true
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    )
      return false
    throw error
  }
}
