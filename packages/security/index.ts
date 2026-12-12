import {
  randomBytes,
  createCipheriv,
  createDecipheriv,
  timingSafeEqual,
  scryptSync
} from 'node:crypto'
export function seal(value: string, key: Buffer) {
  const iv = randomBytes(12),
    c = createCipheriv('aes-256-gcm', key, iv)
  const data = Buffer.concat([c.update(value, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), data]).toString('base64')
}
export function open(value: string, key: Buffer) {
  const b = Buffer.from(value, 'base64'),
    d = createDecipheriv('aes-256-gcm', key, b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString()
}
export function config() {
  const key = Buffer.from(process.env.SESSION_KEY || '', 'base64'),
    password = process.env.OWNER_PASSWORD || ''
  if (key.length !== 32 || password.length < 16)
    throw Error('Configura SESSION_KEY y OWNER_PASSWORD con npm run setup.')
  const salt = randomBytes(16),
    hash = scryptSync(password, salt, 32)
  return {
    key,
    login: (input: string) => timingSafeEqual(hash, scryptSync(input, salt, 32))
  }
}
