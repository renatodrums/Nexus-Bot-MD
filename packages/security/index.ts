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
export function readCredentials(env: NodeJS.ProcessEnv = process.env) {
  const encoded = env.SESSION_KEY?.trim()
  const password = env.OWNER_PASSWORD
  const errors: string[] = []
  let key: Buffer | undefined

  if (!encoded) {
    errors.push('SESSION_KEY falta o está vacía.')
  } else {
    const decoded = Buffer.from(encoded, 'base64')
    const canonical = decoded.toString('base64')
    const accepted = [canonical, canonical.slice(0, -1),
      decoded.toString('base64url'), decoded.toString('base64url') + '=']
    if (decoded.length === 32 && accepted.includes(encoded)) {
      key = decoded
    } else {
      errors.push('SESSION_KEY debe codificar exactamente 32 bytes en Base64 o Base64URL (43 caracteres sin relleno, o 44 con =). Pega solo el valor, sin comillas.')
    }
  }

  if (!password || !password.trim()) {
    errors.push('OWNER_PASSWORD falta o está vacía.')
  } else if (password.length < 16 || password.length > 256) {
    errors.push('OWNER_PASSWORD debe tener entre 16 y 256 caracteres.')
  }

  if (!key || !password || errors.length) {
    const where = env.RENDER === 'true'
      ? 'Revisa Environment en este Web Service de Render.'
      : 'Revisa las variables de entorno de Nexus.'
    throw new Error([where, ...errors].join(' '))
  }
  return { key, password }
}

export function config() {
  const { key, password } = readCredentials()
  const salt = randomBytes(16),
    hash = scryptSync(password, salt, 32)
  return {
    key,
    login: (input: string) => timingSafeEqual(hash, scryptSync(input, salt, 32))
  }
}
