import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { readCredentials } from '../packages/security'

const key = randomBytes(32)
const password = randomBytes(24).toString('hex')
const env = { RENDER: 'true', OWNER_PASSWORD: password, SESSION_KEY: key.toString('base64') }

describe('Credenciales de ejecución', () => {
  it('acepta Base64 y Base64URL canónicos y conserva la contraseña exacta', () => {
    for (const encoded of [key.toString('base64'), key.toString('base64url')]) {
      expect(readCredentials({ ...env, SESSION_KEY: encoded }).key).toEqual(key)
    }
    expect(readCredentials({ ...env, OWNER_PASSWORD: ' ' + password }).password).toBe(' ' + password)
  })

  it('identifica los nombres ausentes sin imprimir los valores', () => {
    expect(() => readCredentials({ RENDER: 'true' })).toThrow(/SESSION_KEY falta.*OWNER_PASSWORD falta/)
    for (const encoded of [env.SESSION_KEY + '!', '"' + env.SESSION_KEY + '"', '11'.repeat(32), randomBytes(31).toString('base64')]) {
      expect(() => readCredentials({ ...env, SESSION_KEY: encoded })).toThrow(/SESSION_KEY debe codificar exactamente 32 bytes/)
    }
    expect(() => readCredentials({ ...env, OWNER_PASSWORD: 'x'.repeat(15) })).toThrow(/OWNER_PASSWORD debe tener entre 16 y 256/)
    expect(() => readCredentials({ ...env, OWNER_PASSWORD: 'x'.repeat(257) })).toThrow(/OWNER_PASSWORD debe tener entre 16 y 256/)
  })

  it('valida los secretos heredados por un proceso hijo sin cargar .env', () => {
    const output = execFileSync(process.execPath, ['--import', 'tsx', 'scripts/check-runtime.ts'], {
      env: { ...process.env, ...env },
      encoding: 'utf8'
    })
    expect(output).toContain('Configuración de autenticación válida')
    expect(output).not.toContain(env.SESSION_KEY)
    expect(output).not.toContain(password)
  })
})
