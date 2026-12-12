// Prueba voluntaria del transporte real sin mostrar el QR ni vincular un número.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { execFileSync } from 'node:child_process'
const dir = mkdtempSync(join(tmpdir(), 'nexus-qr-'))
process.env.DATABASE_URL = 'file:' + join(dir, 'sesion.db')
try {
  execFileSync(process.execPath, ['scripts/database.mjs', '--apply'], {
    stdio: 'pipe'
  })
  const { Connection } = await import('../packages/whatsapp/connection')
  const { db } = await import('../packages/database')
  const connection = new Connection(randomBytes(32))
  try {
    await new Promise<void>((resolve, reject) => {
      const t = setTimeout(
        () => reject(Error('WhatsApp no entregó un QR en 30 segundos.')),
        30000
      )
      connection.on('state', (s) => {
        if (s.qr) {
          clearTimeout(t)
          resolve()
        } else console.log('Estado:', s.status)
      })
      connection.start().catch((e) => {
        clearTimeout(t)
        reject(e)
      })
    })
    console.log(
      'QR recibido del servicio real. Vinculación pendiente del propietario.'
    )
  } finally {
    await connection.stop()
    await db.$disconnect()
  }
} finally {
  rmSync(dir, { recursive: true, force: true })
}
