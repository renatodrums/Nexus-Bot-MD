import React, { useState, useEffect, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { io } from 'socket.io-client'
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  Boxes,
  ChevronRight,
  CircuitBoard,
  Coins,
  Command as Cmd,
  Gamepad2,
  Home,
  KeyRound,
  Layers3,
  LayoutDashboard,
  LogOut,
  Menu,
  Orbit,
  Radio,
  ScanLine,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
  X,
  Zap
} from 'lucide-react'
import './style.css'
const pages = [
  ['Inicio', Home],
  ['Conectar WhatsApp', ScanLine],
  ['Panel de control', LayoutDashboard],
  ['Grupos', Layers3],
  ['Usuarios', Users],
  ['Comandos', Cmd],
  ['Inteligencia artificial', Bot],
  ['Economía', Coins],
  ['Personajes', Boxes],
  ['Minijuegos', Gamepad2],
  ['Configuración', Settings],
  ['Seguridad', ShieldCheck],
  ['Documentación', BookOpen]
] as const
type Conn = { status: string; qr: string; account: string }
type Chat = {
  id: string
  authorized: boolean
  antilink: boolean
  antispam: boolean
  welcome: string
  farewell: string
  rules: string
  words: string[]
}
type Data = {
  connection: Conn
  settings: {
    name: string
    prefix: string
    maintenance: boolean
    privateMode: boolean
    disabled: string[]
  }
  chats: Chat[]
  users: { name: string; id: string }[]
  events: {
    id: number
    at: string
    kind: string
    scope: string
    detail: string
  }[]
  count: number
  stats: {
    incidents: number
    uptime: number
    ram: number
    cpu: number
    coins: number
    games: number
  }
  commands: {
    name: string
    aliases: string[]
    role: string
    category: string
    help: string
  }[]
  catalog: { id: string; name: string; rarity: string; cost: number }[]
  ai: boolean
}
async function api(path: string, body?: unknown) {
  const res = await fetch(
    '/api/' + path,
    body === undefined
      ? {}
      : {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        }
  )
  if (!res.ok) {
    const e = await res.json().catch(() => ({}))
    throw Error(
      e.error ||
        (res.status === 401
          ? 'Sesión no válida.'
          : 'Solicitud rechazada (' + res.status + ').')
    )
  }
  return res.json()
}
function Brand() {
  return (
    <div className="brand">
      <span className="logo">
        <Orbit size={24} />
      </span>
      NEXUS <small>BOT MD</small>
    </div>
  )
}
function App() {
  const [d, D] = useState<Data | null>(null),
    [ready, R] = useState(false),
    [pwd, P] = useState(''),
    [notice, N] = useState(''),
    [page, V] = useState('Inicio'),
    [menu, M] = useState(false),
    [busy, B] = useState(false),
    [q, Q] = useState(''),
    [code, K] = useState(''),
    [groups, G] = useState<{ id: string; name: string }[]>([]),
    [selected, C] = useState(''),
    [draft, F] = useState<Chat | null>(null)
  const refresh = async () => {
    const data = await api('panel')
    D(data)
  }
  useEffect(() => {
    refresh()
      .catch(() => {})
      .finally(() => R(true))
  }, [])
  const signed = !!d
  useEffect(() => {
    if (!signed) return
    const socket = io({ transports: ['polling', 'websocket'] })
    socket.on('estado', (c: Conn) => {
      D((x) => (x ? { ...x, connection: c } : null))
      if (!c.qr) K('')
    })
    socket.on('disconnect', (reason) => {
      if (reason === 'io server disconnect') refresh().catch(() => D(null))
    })
    const t = setInterval(() => refresh().catch(() => D(null)), 15000)
    return () => {
      socket.disconnect()
      clearInterval(t)
    }
  }, [signed])
  function nav(p: string) {
    V(p)
    M(false)
    Q('')
    N('')
  }
  async function act(fn: () => Promise<unknown>, msg = 'Cambios guardados.') {
    if (busy) return
    B(true)
    N('')
    try {
      await fn()
      await refresh()
      N(msg)
    } catch (e) {
      N((e as Error).message)
    } finally {
      B(false)
    }
  }
  async function leave(all = false) {
    try {
      await api(all ? 'sesiones/revocar' : 'logout', {})
      D(null)
      N('')
      K('')
      C('')
      F(null)
      G([])
      nav('Inicio')
    } catch (e) {
      N((e as Error).message)
    }
  }
  function form(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    return Object.fromEntries(new FormData(e.currentTarget))
  }
  if (!ready)
    return (
      <main className="loading">
        <Brand />
        <p>Abriendo el panel…</p>
      </main>
    )
  if (!d)
    return (
      <main className="login">
        <div className="loginArt">
          <Brand />
          <div className="radar">
            <i />
            <i />
            <i />
            <Orbit size={78} />
          </div>
          <div className="coverCopy">
            <span>DISPOSITIVOS VINCULADOS</span>
            <h1>Nexus Bot MD</h1>
            <p>Administración de WhatsApp Messenger</p>
          </div>
        </div>
        <form
          className="signin"
          onSubmit={async (e) => {
            e.preventDefault()
            B(true)
            try {
              await api('login', { password: pwd })
              P('')
              await refresh()
              N('')
            } catch {
              N('Revisa la contraseña o intenta de nuevo más tarde.')
            } finally {
              B(false)
            }
          }}
        >
          <div className="tile">
            <KeyRound />
          </div>
          <h1>Acceso al panel</h1>
          <p>Ingresa con la contraseña del propietario.</p>
          <label>
            Contraseña
            <input
              type="password"
              required
              autoComplete="current-password"
              value={pwd}
              onChange={(e) => P(e.target.value)}
            />
          </label>
          <button disabled={busy}>
            Entrar al panel <ArrowRight size={17} />
          </button>
          <div role="status">{notice}</div>
        </form>
      </main>
    )
  const c = d.connection,
    s = d.settings,
    cmds = d.commands.filter((v) =>
      (v.name + ' ' + v.aliases.join(' ') + ' ' + v.help)
        .toLowerCase()
        .includes(q.toLowerCase())
    )
  const connect = () =>
    act(() => api('conexion/conectar', {}), 'Conexión solicitada.')
  const changeChat = (id: string) => {
    C(id)
    F(
      d.chats.find((x) => x.id === id) || {
        id,
        authorized: false,
        antilink: false,
        antispam: true,
        welcome: '',
        farewell: '',
        rules: '',
        words: []
      }
    )
  }
  const metrics = [
    [
      'Grupos autorizados',
      d.chats.filter((x) => x.authorized && x.id.endsWith('@g.us')).length,
      Layers3
    ],
    ['Comandos ejecutados', d.count, Cmd],
    ['Incidencias abiertas', d.stats.incidents, ShieldCheck]
  ] as const
  const list = (items: React.ReactNode[], empty: string) =>
    items.length ? items : <p className="empty">{empty}</p>
  const events = (all: boolean) => (
    <section className="card">
      <h2>{all ? 'Registro de actividad' : 'Actividad reciente'}</h2>
      {list(
        d.events.slice(0, all ? 100 : 5).map((e) => (
          <div className="row" key={e.id}>
            <Activity size={18} />
            <div>
              <b>{e.detail}</b>
              <small>
                {e.kind} · {new Date(e.at).toLocaleString('es')}
              </small>
            </div>
            {e.kind === 'incidencia' && (
              <button
                className="minor"
                onClick={() => act(() => api('revisar', { id: e.id }))}
              >
                Marcar revisada
              </button>
            )}
          </div>
        )),
        'Aquí aparecerán los comandos, cambios e incidencias.'
      )}
    </section>
  )
  const library = (cat?: string) => (
    <section className="card">
      <div className="search">
        <Search size={18} />
        <input
          aria-label="Buscar comandos"
          placeholder="Buscar comandos o alias"
          value={q}
          onChange={(e) => Q(e.target.value)}
        />
      </div>
      {list(
        cmds
          .filter((v) => !cat || v.category === cat)
          .map((v) => (
            <div className="row" key={v.name}>
              <div>
                <b className="mono">{s.prefix + v.name}</b>
                <small>
                  {v.help} · {v.role}
                </small>
              </div>
              {v.role !== 'propietario' && (
                <button
                  className="minor"
                  disabled={busy}
                  onClick={() =>
                    act(() =>
                      api('config', {
                        disabled: s.disabled.includes(v.name)
                          ? s.disabled.filter((x) => x !== v.name)
                          : [...s.disabled, v.name]
                      })
                    )
                  }
                >
                  {s.disabled.includes(v.name) ? 'Activar' : 'Desactivar'}
                </button>
              )}
            </div>
          )),
        'Sin coincidencias.'
      )}
    </section>
  )
  return (
    <div className="shell">
      {menu && (
        <button
          className="backdrop"
          aria-label="Cerrar navegación"
          onClick={() => M(false)}
        />
      )}
      <aside className={menu ? 'open' : ''}>
        <Brand />
        <nav>
          {pages.map(([p, I]) => (
            <button
              key={p}
              aria-current={p === page ? 'page' : undefined}
              onClick={() => nav(p)}
            >
              <I size={17} />
              {p}
            </button>
          ))}
        </nav>
        <button className="logout" onClick={() => leave()}>
          <LogOut size={16} />
          Cerrar sesión
        </button>
      </aside>
      <div className="content">
        <header>
          <button
            className="mobile minor"
            aria-label="Abrir navegación"
            onClick={() => M(true)}
          >
            <Menu />
          </button>
          <span>
            Nexus <ChevronRight size={14} /> {page}
          </span>
          <span className="owner">
            <ShieldCheck size={15} />
            Propietario
          </span>
        </header>
        <main className="workspace">
          <h1>{page}</h1>
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button aria-label="Cerrar aviso" onClick={() => N('')}>
                <X size={15} />
              </button>
            </div>
          )}
          {page === 'Inicio' && (
            <>
              <section className="hero">
                <div>
                  <div className="status">
                    <i className={c.status === 'Conectado' ? 'online' : ''} />
                    {c.status}
                  </div>
                  <h2>{c.account || s.name}</h2>
                  <p>
                    {c.status === 'Conectado'
                      ? 'Tu dispositivo vinculado está en línea.'
                      : 'Vincula tu cuenta para recibir comandos en tus chats autorizados.'}
                  </p>
                  <button onClick={() => nav('Conectar WhatsApp')}>
                    {c.status === 'Conectado'
                      ? 'Ver conexión'
                      : 'Conectar WhatsApp'}
                    <ArrowRight size={16} />
                  </button>
                </div>
                <div className="orbitArt">
                  <Orbit size={84} strokeWidth={0.9} />
                </div>
              </section>
              <div className="metrics">
                {metrics.map(([label, value, I]) => (
                  <div className="card metric" key={label}>
                    <I />
                    <strong>{value}</strong>
                    <small>{label}</small>
                  </div>
                ))}
              </div>
              {events(false)}
            </>
          )}
          {page === 'Conectar WhatsApp' && (
            <section className="card">
              <div className="tile">
                <Smartphone />
              </div>
              <h2>Dispositivo de WhatsApp</h2>
              <p>
                Abre Dispositivos vinculados en tu teléfono y elige Vincular un
                dispositivo. Escanea el QR desde WhatsApp Messenger.
              </p>
              <div className="status">
                <i className={c.status === 'Conectado' ? 'online' : ''} />
                {c.status} {c.account}
              </div>
              {c.qr && (
                <img
                  className="qr"
                  alt="Código QR privado de vinculación"
                  src={c.qr}
                />
              )}
              <div className="actions">
                <button
                  disabled={
                    busy ||
                    [
                      'Conectado',
                      'Conectando',
                      'Esperando renovación',
                      'Esperando escaneo'
                    ].includes(c.status)
                  }
                  onClick={connect}
                >
                  Conectar WhatsApp
                </button>
                <button
                  className="minor"
                  onClick={() => {
                    if (
                      confirm(
                        '¿Revocar la sesión y borrar sus claves guardadas?'
                      )
                    )
                      act(
                        () => api('conexion/revocar', {}),
                        'Sesión eliminada.'
                      )
                  }}
                >
                  Revocar sesión
                </button>
              </div>
              {c.qr && (
                <form
                  onSubmit={(e) => {
                    const v = form(e)
                    act(
                      async () => K((await api('conexion/codigo', v)).code),
                      'Código generado.'
                    )
                  }}
                >
                  <label>
                    Número propio con código de país
                    <input
                      name="number"
                      inputMode="numeric"
                      pattern="[0-9]{8,15}"
                      required
                    />
                  </label>
                  <button className="minor">
                    Generar código de emparejamiento
                  </button>
                  {code && <output>{code}</output>}
                </form>
              )}
            </section>
          )}
          {page === 'Panel de control' && (
            <>
              <div className="metrics">
                {[
                  ['Memoria', d.stats.ram + ' MB'],
                  ['CPU', d.stats.cpu + ' %'],
                  ['Tiempo activo', Math.floor(d.stats.uptime / 60) + ' min']
                ].map(([l, v]) => (
                  <div className="card metric" key={l}>
                    <CircuitBoard />
                    <strong>{v}</strong>
                    <small>{l}</small>
                  </div>
                ))}
              </div>
              {events(true)}
            </>
          )}
          {page === 'Grupos' && (
            <section className="card">
              <h2>Chats autorizados</h2>
              <p>
                Elige un grupo de tu cuenta o ingresa el identificador de un
                chat privado con permiso de su participante.
              </p>
              <button
                className="minor"
                onClick={() =>
                  act(async () => G(await api('grupos')), 'Lista actualizada.')
                }
              >
                Consultar grupos vinculados
              </button>
              {[
                ...new Set([
                  ...groups.map((x) => x.id),
                  ...d.chats.map((x) => x.id)
                ])
              ].map((id) => (
                <button
                  className="choice"
                  key={id}
                  onClick={() => changeChat(id)}
                >
                  {groups.find((x) => x.id === id)?.name || id}
                  <ChevronRight size={14} />
                </button>
              ))}
              <form
                onSubmit={(e) => {
                  const v = form(e)
                  changeChat(String(v.id))
                }}
              >
                <label>
                  Identificador del chat
                  <input
                    name="id"
                    placeholder="Número@s.whatsapp.net"
                    required
                  />
                </label>
                <button className="minor">Editar chat</button>
              </form>
              {draft && (
                <form
                  key={selected}
                  onSubmit={(e) => {
                    const v = form(e)
                    act(() =>
                      api('chat', {
                        id: selected,
                        ...v,
                        words: String(v.words)
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                        authorized: v.authorized === 'on',
                        antilink: v.antilink === 'on',
                        antispam: v.antispam === 'on'
                      })
                    )
                  }}
                >
                  <h3>{selected}</h3>
                  {(['authorized', 'antispam', 'antilink'] as const).map(
                    (k, i) => (
                      <label className="check" key={k}>
                        <input
                          name={k}
                          type="checkbox"
                          defaultChecked={draft[k]}
                        />
                        {
                          [
                            'Autorizar este chat',
                            'Detectar spam y flood',
                            'Revisar enlaces'
                          ][i]
                        }
                      </label>
                    )
                  )}
                  {(['rules', 'welcome', 'farewell', 'words'] as const).map(
                    (k, i) => (
                      <label key={k}>
                        {
                          [
                            'Reglas',
                            'Bienvenida',
                            'Despedida',
                            'Filtro de palabras (separadas por coma)'
                          ][i]
                        }
                        <input name={k} defaultValue={String(draft[k])} />
                      </label>
                    )
                  )}
                  <button>Guardar chat</button>
                </form>
              )}
            </section>
          )}
          {page === 'Usuarios' && (
            <section className="card">
              <h2>Participantes con actividad</h2>
              {list(
                d.users.map((u) => (
                  <div className="row" key={u.id}>
                    <Users />
                    <div>
                      <b>{u.name}</b>
                      <small>{u.id}</small>
                    </div>
                  </div>
                )),
                'Aún no hay participantes registrados.'
              )}
            </section>
          )}
          {page === 'Comandos' && library()}
          {page === 'Inteligencia artificial' && (
            <>
              <section className="card">
                <Bot />
                <h2>Gemini</h2>
                <p>
                  {d.ai
                    ? 'Proveedor configurado.'
                    : 'Proveedor desactivado. Define GEMINI_API_KEY en el servidor para activarlo.'}{' '}
                  Cada participante acepta en privado con {s.prefix}consentiria
                  si.
                </p>
              </section>
              {library(page)}
            </>
          )}
          {page === 'Economía' && (
            <>
              <section className="card metric">
                <Coins />
                <strong>{d.stats.coins} NC</strong>
                <small>Monedas virtuales en circulación</small>
              </section>
              {library(page)}
            </>
          )}
          {page === 'Personajes' && (
            <>
              <div className="metrics">
                {d.catalog.map((x) => (
                  <div className="card" key={x.id}>
                    <Orbit />
                    <h3>{x.name}</h3>
                    <p>
                      {x.rarity} · {x.cost} NC
                    </p>
                  </div>
                ))}
              </div>
              {library(page)}
            </>
          )}
          {page === 'Minijuegos' && (
            <>
              <section className="card metric">
                <Gamepad2 />
                <strong>{d.stats.games}</strong>
                <small>Partidas en curso</small>
              </section>
              {library(page)}
            </>
          )}
          {page === 'Configuración' && (
            <form
              className="card"
              onSubmit={(e) => {
                const v = form(e)
                act(() =>
                  api('config', {
                    ...v,
                    maintenance: v.maintenance === 'on',
                    privateMode: v.privateMode === 'on'
                  })
                )
              }}
            >
              <h2>Identidad y acceso</h2>
              <label>
                Nombre del bot
                <input
                  name="name"
                  defaultValue={s.name}
                  maxLength={40}
                  required
                />
              </label>
              <label>
                Prefijo
                <input
                  name="prefix"
                  defaultValue={s.prefix}
                  maxLength={3}
                  required
                />
              </label>
              <label className="check">
                <input
                  name="privateMode"
                  type="checkbox"
                  defaultChecked={s.privateMode}
                />
                Solo el propietario puede ejecutar comandos
              </label>
              <label className="check">
                <input
                  name="maintenance"
                  type="checkbox"
                  defaultChecked={s.maintenance}
                />
                Modo mantenimiento
              </label>
              <button>Guardar configuración</button>
            </form>
          )}
          {page === 'Seguridad' && (
            <>
              <section className="card">
                <ShieldCheck />
                <h2>Sesiones y copias</h2>
                <p>
                  La sesión del panel vence a las 8 horas. El respaldo JSON
                  contiene datos de participantes. Guárdalo en un lugar privado.
                </p>
                <div className="actions">
                  <a className="button" href="/api/backup" download>
                    Descargar respaldo
                  </a>
                  <button
                    className="minor"
                    onClick={() => {
                      if (confirm('¿Cerrar todas las sesiones del panel?'))
                        leave(true)
                    }}
                  >
                    Cerrar todas las sesiones
                  </button>
                </div>
              </section>
              {events(true)}
            </>
          )}
          {page === 'Documentación' && (
            <section className="card">
              <BookOpen />
              <h2>Vincular y administrar</h2>
              <ol>
                <li>Abre Conectar WhatsApp y solicita el QR privado.</li>
                <li>
                  Desde tu teléfono, abre Dispositivos vinculados y escanea el
                  código.
                </li>
                <li>En Grupos, elige un chat, marca Autorizar y guarda.</li>
                <li>
                  Envía {s.prefix}menu en ese chat. Revisa la actividad en el
                  panel.
                </li>
              </ol>
              <h3>Privacidad</h3>
              <p>
                Baileys es una integración no oficial. Los cambios en WhatsApp
                pueden interrumpirla y la cuenta puede sufrir restricciones.
                Vincula únicamente un número propio.
              </p>
              <p>
                Para retirar el acceso, revoca la sesión aquí y verifica en
                Dispositivos vinculados del teléfono.
              </p>
              <button className="minor" onClick={() => nav('Comandos')}>
                Abrir documentación de comandos <ArrowRight size={15} />
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {})
