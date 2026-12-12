import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
const password = randomBytes(20).toString('base64url')
writeFileSync(
  '.env',
  'OWNER_PASSWORD=' +
    password +
    '\nSESSION_KEY=' +
    randomBytes(32).toString('base64') +
    '\nPORT=3000\n',
  { flag: 'wx', mode: 0o600 }
)
console.log('Contraseña inicial del panel (guárdala en privado): ' + password)
