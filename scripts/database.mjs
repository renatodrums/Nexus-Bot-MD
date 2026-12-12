import 'dotenv/config'
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  openSync,
  closeSync
} from 'node:fs'
import { resolve, dirname, isAbsolute } from 'node:path'
import { execFileSync } from 'node:child_process'
mkdirSync('data', { recursive: true })
const onRender = process.env.RENDER === 'true'
const url = process.env.DATABASE_URL || 'file:' + resolve('data/nexus.db')
if (onRender && !/^postgres(?:ql)?:\/\//.test(url))
  throw Error('En Render, DATABASE_URL debe apuntar a Neon PostgreSQL.')
const apply = process.argv.includes('--apply')
const direct = process.env.DIRECT_DATABASE_URL
if (direct && (!url.startsWith('postgres') || !/^postgres(?:ql)?:\/\//.test(direct)))
  throw Error('DIRECT_DATABASE_URL requiere dos URL de PostgreSQL.')
const postgresClientBuilt = process.env.NEXUS_POSTGRES_BUILD === '1'

if (url.startsWith('file:')) {
  const path = url.slice(5)
  if (!isAbsolute(path))
    throw Error('Usa una ruta SQLite absoluta en DATABASE_URL.')
  mkdirSync(dirname(path), { recursive: true })
  closeSync(openSync(path, 'a'))
}
process.env.DATABASE_URL = url
const schema = 'packages/database/runtime.prisma'
writeFileSync(
  schema,
  readFileSync('packages/database/schema.prisma', 'utf8').replace(
    '"sqlite"',
    url.startsWith('postgres') ? '"postgresql"' : '"sqlite"'
  )
)
for (const args of [
  ...(!apply || !postgresClientBuilt || !url.startsWith('postgres') ? [['generate']] : []),
  ...(apply
    ? [['db', 'push', '--skip-generate']]
    : [])
])
  execFileSync(
    process.execPath,
    [
      resolve('node_modules/prisma/build/index.js'),
      ...args,
      '--schema',
      schema
    ],
    {
      stdio: 'inherit',
      env: { ...process.env, DATABASE_URL: args[0] === 'db' && direct ? direct : url }
    }
  )
