import {EnvHttpProxyAgent,setGlobalDispatcher} from 'undici'
import express from 'express'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { createServer } from 'node:http'
import { randomBytes } from 'node:crypto'
import { resolve } from 'node:path'
import { Server } from 'socket.io'
import { config } from '../../packages/security'
import { Connection } from '../../packages/whatsapp/connection'
import { db, get, put, audit } from '../../packages/database'
import {
  settings,
  group,
  groupDefaults,
  updateSettings,
  requireValue,
  UserError
} from '../../packages/core'
import { register, commands, registry } from '../../packages/commands/registry'
import { attachBot } from '../bot'
import { catalog } from '../../packages/economy'
import { backup } from '../../packages/commands/owner'
const secrets = config(),
  origin = (process.env.PUBLIC_ORIGIN || process.env.RENDER_EXTERNAL_URL)?.replace(/\/$/, ''),
  prod = process.env.NODE_ENV === 'production'
if (prod && (!origin || !origin.startsWith('https://')))
  throw Error('Configura PUBLIC_ORIGIN con HTTPS.')
if(process.env.HTTPS_PROXY||process.env.HTTP_PROXY||process.env.https_proxy||process.env.http_proxy)setGlobalDispatcher(new EnvHttpProxyAgent())
await register()
const app = express(),
  http = createServer(app),
  conn = new Connection(secrets.key)
attachBot(conn)
const sessions = new Map<string, number>()
const token = (s?: string) => s?.match(/(?:^|;\s*)nexus=([\w-]+)/)?.[1] || ''
const valid = (s?: string) => (sessions.get(token(s)) || 0) > Date.now()
const io = new Server(http, {
  maxHttpBufferSize: 16384,
  allowRequest: (req, cb) =>
    cb(
      null,
      valid(req.headers.cookie) &&
        (!req.headers.origin ||
          req.headers.origin === (origin || 'http://' + req.headers.host))
    )
})
io.use((socket, next) =>
  valid(socket.request.headers.cookie) ? next() : next(Error('Acceso denegado'))
)
io.on('connection', (socket) => {
  socket.join(token(socket.request.headers.cookie))
  socket.emit('estado', conn.snapshot())
})
conn.on('state', (state) => {
  for (const socket of io.sockets.sockets.values())
    if (valid(socket.request.headers.cookie)) socket.emit('estado', state)
    else socket.disconnect(true)
})
setInterval(() => {
  for (const [id, exp] of sessions)
    if (exp <= Date.now()) {
      sessions.delete(id)
      io.in(id).disconnectSockets(true)
    }
}, 30000).unref()
if (prod) app.set('trust proxy', 1)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        'img-src': ["'self'", 'data:'],
        'upgrade-insecure-requests': prod ? [] : null
      }
    },
    strictTransportSecurity: prod ? undefined : false
  })
)
app.get('/health', (_req, res) => {
  res.set('Cache-Control', 'no-store').json({ estado: 'activo' })
})
app.use(
  '/api',
  (req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (prod && !req.secure) {
      res.sendStatus(403)
      return
    }
    if (
      req.method !== 'GET' &&
      (req.headers.origin !== (origin || 'http://' + req.headers.host) ||
        !req.is('application/json'))
    ) {
      res.sendStatus(403)
      return
    }
    next()
  },
  rateLimit({ windowMs: 60000, limit: 160 }),
  express.json({ limit: '24kb' })
)
const cookie = {
  httpOnly: true,
  sameSite: 'strict' as const,
  secure: prod,
  path: '/'
}
app.post(
  '/api/login',
  rateLimit({ windowMs: 900000, limit: 12 }),
  (req, res) => {
    const p = req.body?.password
    if (typeof p !== 'string' || p.length > 256 || !secrets.login(p)) {
      res.sendStatus(401)
      return
    }
    const id = randomBytes(32).toString('base64url')
    sessions.set(id, Date.now() + 8 * 3600000)
    res.cookie('nexus', id, { ...cookie, maxAge: 8 * 3600000 })
    res.json({ ok: true })
  }
)
app.use('/api', (req, res, next) => {
  if (!valid(req.headers.cookie)) {
    res.sendStatus(401)
    return
  }
  next()
})
app.post('/api/logout', (req, res) => {
  const id = token(req.headers.cookie)
  sessions.delete(id)
  io.in(id).disconnectSockets(true)
  res.clearCookie('nexus', cookie).json({ ok: true })
})
app.post('/api/sesiones/revocar', async (_req, res) => {
  sessions.clear()
  io.disconnectSockets(true)
  await audit('panel', 'administración', 'Sesiones web revocadas')
  res.clearCookie('nexus', cookie).json({ ok: true })
})
let cpu = 0,
  lastCpu = process.cpuUsage(),
  lastTime = performance.now()
setInterval(() => {
  const now = performance.now(),
    d = process.cpuUsage(lastCpu)
  cpu = Math.round((d.user + d.system) / (now - lastTime) / 10)
  lastCpu = process.cpuUsage()
  lastTime = now
}, 3000).unref()
app.get('/api/panel', async (_req, res) => {
  const [s, chats, users, events, count, balances, games, incidents] =
    await Promise.all([
      settings(),
      db.entry.findMany({ where: { scope: 'chats' } }),
      db.entry.findMany({ where: { scope: 'usuarios' }, take: 200 }),
      db.event.findMany({ orderBy: { id: 'desc' }, take: 100 }),
      db.event.count({ where: { kind: 'comando' } }),
      db.entry.findMany({ where: { scope: { startsWith: 'perfiles:' } } }),
      db.entry.findMany({ where: { scope: { startsWith: 'partidas:' } } }),
      db.event.count({ where: { kind: 'incidencia' } })
    ])
  res.json({
    settings: s,
    chats: chats.map((x) => ({ id: x.key, ...JSON.parse(x.value) })),
    users: users.map((x) => ({ id: x.key, ...JSON.parse(x.value) })),
    events,
    count,
    stats: {
      incidents,
      uptime: Math.floor(process.uptime()),
      ram: Math.round(process.memoryUsage().rss / 1048576),
      cpu,
      coins: balances.reduce((n, r) => n + JSON.parse(r.value).coins, 0),
      games: games.filter((g) => JSON.parse(g.value)?.until > Date.now()).length
    },
    commands: commands.map(({ run, ...data }) => data),
    catalog,
    ai: !!process.env.GEMINI_API_KEY,
    connection: conn.snapshot()
  })
})
let changing = false
app.post('/api/conexion/:action', async (req, res) => {
  requireValue(!changing, 'Hay una operación en curso.')
  changing = true
  try {
    const a = req.params.action
    if (a === 'conectar') await conn.start()
    else if (a === 'revocar') await conn.stop(true)
    else if (a === 'codigo') {
      requireValue(
        conn.socket && conn.qr && /^\d{8,15}$/.test(req.body.number),
        'Espera el QR e indica tu número con código de país.'
      )
      const code = await conn.socket.requestPairingCode(req.body.number)
      res.json({ code })
      return
    } else throw new UserError('Acción desconocida.')
    await audit('panel', 'administración', a)
    res.json(conn.snapshot())
  } finally {
    changing = false
  }
})
app.get('/api/grupos', async (_req, res) => {
  requireValue(
    conn.status === 'Conectado' && conn.socket,
    'Primero vincula WhatsApp.'
  )
  const groups = await conn.socket.groupFetchAllParticipating()
  res.json(Object.values(groups).map((g) => ({ id: g.id, name: g.subject })))
})
app.post('/api/chat', async (req, res) => {
  const b = req.body,
    id = String(b.id)
  requireValue(
    /^\d[\d-]{3,30}@(g\.us|s\.whatsapp\.net|lid)$/.test(id),
    'Identificador de chat inválido.'
  )
  const cfg = await group(id)
  for (const k of ['authorized', 'antilink', 'antispam'] as const)
    if (typeof b[k] === 'boolean') cfg[k] = b[k]
  for (const k of ['welcome', 'farewell', 'rules'] as const)
    if (typeof b[k] === 'string') cfg[k] = b[k].slice(0, 500)
  if (Array.isArray(b.words))
    cfg.words = b.words
      .filter((s: unknown) => typeof s === 'string' && s.length <= 60)
      .slice(0, 40)
  await put('chats', id, cfg)
  await audit(id, 'administración', 'Ajustes del chat actualizados')
  res.json({ ok: true })
})
app.post('/api/config', async (req, res) => {
  const b = req.body,
    s = await settings()
  if (b.name !== undefined) {
    requireValue(
      typeof b.name === 'string' && b.name.trim() && b.name.length <= 40,
      'Nombre inválido.'
    )
    s.name = b.name.trim()
  }
  if (b.prefix !== undefined) {
    requireValue(
      typeof b.prefix === 'string' && /^\S{1,3}$/.test(b.prefix),
      'Prefijo inválido.'
    )
    s.prefix = b.prefix
  }
  for (const k of ['maintenance', 'privateMode'] as const)
    if (typeof b[k] === 'boolean') s[k] = b[k]
  if (Array.isArray(b.disabled))
    s.disabled = [
      ...new Set<string>(
        b.disabled.filter(
          (n: string) =>
            registry.has(n) && registry.get(n)!.role !== 'propietario'
        )
      )
    ]
  await updateSettings(s)
  await audit('panel', 'administración', 'Configuración actualizada')
  res.json({ ok: true })
})
app.post('/api/revisar', async (req, res) => {
  const id = Number(req.body.id)
  requireValue(Number.isSafeInteger(id), 'Incidencia inválida.')
  const r = await db.event.updateMany({
    where: { id, kind: 'incidencia' },
    data: { kind: 'revisada' }
  })
  requireValue(r.count, 'La incidencia ya fue revisada.')
  await audit('panel', 'administración', 'Revisión de incidencia ' + id)
  res.json({ ok: true })
})
app.get('/api/backup', async (_req, res) => {
  await audit('panel', 'administración', 'Descarga de respaldo')
  res.attachment('nexus-datos.json').json(await backup())
})
app.use('/api', (_req, res) => res.sendStatus(404))
app.use(express.static(resolve('apps/web/dist')))
app.get('/{*path}', (_req, res) =>
  res.sendFile(resolve('apps/web/dist/index.html'))
)
app.use(
  (
    e: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    if (!(e instanceof UserError))
      void audit('panel', 'error', 'Solicitud fallida').catch(() => {})
    res
      .status(e instanceof UserError ? 400 : 500)
      .json({
        error:
          e instanceof UserError
            ? e.message
            : 'No se pudo completar la operación.'
      })
  }
)
const savedSession = await get('wa-auth', 'creds', '')
http.listen(
  Number(process.env.PORT || 3000),
  process.env.RENDER === 'true' ? '0.0.0.0' : process.env.BIND_ADDRESS || '0.0.0.0'
)
if (savedSession) await conn.start().catch(() => {})
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, async () => {
    await conn.stop()
    io.close()
    http.close()
    await db.$disconnect()
    process.exit(0)
  })
