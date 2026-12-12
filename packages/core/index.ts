import type {
  WASocket,
  WAMessage,
  GroupMetadata
} from '@whiskeysockets/baileys'
import { get, put } from '../database'
export const defaults = {
  name: 'NEXUS BOT MD',
  prefix: '#',
  privateMode: false,
  maintenance: false,
  disabled: [] as string[]
}
export const groupDefaults = {
  authorized: false,
  antilink: false,
  antispam: true,
  welcome: '',
  farewell: '',
  rules: '',
  words: [] as string[]
}
export const settings = async () => ({
  ...defaults,
  ...(await get('system', 'settings', {}))
})
export const group = async (jid: string) => ({
  ...groupDefaults,
  ...(await get('chats', jid, {}))
})
export type Role = 'usuario' | 'admin' | 'propietario'
export type Context = {
  sock: WASocket
  msg: WAMessage
  chat: string
  user: string
  name: string
  text: string
  target: string
  owner: boolean
  admin: boolean
  botAdmin: boolean
  meta?: GroupMetadata
  prefix: string
  cmd: string
  args: string
  reply: (s: string) => Promise<void>
  restart: () => Promise<void>
}
export type Command = {
  name: string
  aliases: string[]
  category: string
  role: Role
  help: string
  cooldown: number
  run: (c: Context) => Promise<string | void>
}
export const permitted = (role: Role, owner: boolean, admin: boolean) =>
  role === 'usuario' || (role === 'propietario' ? owner : admin)
export async function updateSettings(patch: Partial<typeof defaults>) {
  return put('system', 'settings', { ...(await settings()), ...patch })
}
export class UserError extends Error {}
export function requireValue(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) throw new UserError(message)
}
export function participant(c: Context) {
  requireValue(
    c.target &&
      c.meta?.participants.some((p) =>
        [p.id, p.lid, p.phoneNumber].includes(c.target)
      ),
    'Menciona a un participante de este grupo.'
  )
  const p = c.meta!.participants.find((p) =>
    [p.id, p.lid, p.phoneNumber].includes(c.target)
  )!
  return p.phoneNumber || p.id
}
export const userScope = (c: Context) => 'persona:' + c.chat + ':' + c.user
