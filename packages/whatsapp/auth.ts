import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationState,
  type SignalDataTypeMap
} from '@whiskeysockets/baileys'
import { db, get, put, atomic } from '../database'
import { seal, open } from '../security'
export async function authState(key: Buffer) {
  const scope = 'wa-auth'
  const decode = (s: string) => JSON.parse(open(s, key), BufferJSON.reviver)
  const encode = (v: unknown) =>
    seal(JSON.stringify(v, BufferJSON.replacer), key)
  const existing = await get(scope, 'creds', '')
  const creds = existing ? decode(existing) : initAuthCreds()
  const state: AuthenticationState = {
    creds,
    keys: {
      async get<T extends keyof SignalDataTypeMap>(type: T, ids: string[]) {
        const rows = await db.entry.findMany({
          where: { scope, key: { in: ids.map((id) => type + ':' + id) } }
        })
        return Object.fromEntries(
          rows.map((row) => {
            let v = decode(JSON.parse(row.value))
            if (type === 'app-state-sync-key')
              v = proto.Message.AppStateSyncKeyData.fromObject(v)
            return [row.key.slice(type.length + 1), v]
          })
        )
      },
      async set(data) {
        await atomic(async (tx) => {
          for (const [type, items] of Object.entries(data))
            for (const [id, v] of Object.entries(items || {})) {
              const k = type + ':' + id
              if (v) await put(scope, k, encode(v), tx)
              else await tx.entry.deleteMany({ where: { scope, key: k } })
            }
        })
      }
    }
  }
  return { state, save: () => put(scope, 'creds', encode(creds)) }
}
