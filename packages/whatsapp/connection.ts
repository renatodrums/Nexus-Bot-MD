import { HttpsProxyAgent } from 'https-proxy-agent'
import { getProxyForUrl } from 'proxy-from-env'
import makeWASocket, {
  DisconnectReason,
  type WASocket
} from '@whiskeysockets/baileys'
import pino from 'pino'
import { EventEmitter } from 'node:events'
import QRCode from 'qrcode'
import { authState } from './auth'
import { db, audit } from '../database'
const terminal = new Set<number>([
  DisconnectReason.loggedOut,
  DisconnectReason.forbidden,
  DisconnectReason.badSession,
  DisconnectReason.multideviceMismatch,
  DisconnectReason.connectionReplaced
])
export class Connection extends EventEmitter {
  socket?: WASocket
  status = 'Desconectado'
  qr = ''
  account = ''
  private attempt = 0
  private version = 0
  private qrSerial = 0
  private timer?: NodeJS.Timeout
  private expiry?: NodeJS.Timeout
  private pending: Promise<unknown> = Promise.resolve()
  constructor(
    private key: Buffer,
    private factory: typeof makeWASocket = makeWASocket
  ) {
    super()
  }
  snapshot() {
    return { status: this.status, qr: this.qr, account: this.account }
  }
  private publish(status: string) {
    this.status = status
    this.emit('state', this.snapshot())
  }
  private clearQR() {
    clearTimeout(this.expiry)
    this.qrSerial++
    this.qr = ''
  }
  async start() {
    if (this.socket || this.status === 'Conectando') return
    clearTimeout(this.timer)
    const v = ++this.version
    this.publish('Conectando')
    try {
      await this.pending
      const auth = await authState(this.key)
      if (v !== this.version) return
      const proxy = getProxyForUrl('https://web.whatsapp.com/ws/chat')
      const sock = this.factory({
        agent: proxy ? new HttpsProxyAgent(proxy) : undefined,
        auth: auth.state,
        qrTimeout: 20000,
        logger: pino({ level: 'silent' }),
        syncFullHistory: false,
        markOnlineOnConnect: false,
        shouldSyncHistoryMessage: () => false,
        generateHighQualityLinkPreview: false
      })
      this.socket = sock
      sock.ev.on('creds.update', () => {
        if (this.version === v)
          this.pending = this.pending
            .then(() => auth.save())
            .catch(() => {
              this.fail('Error al guardar la sesión')
            })
      })
      sock.ev.on('connection.update', (u) => {
        if (this.version !== v) return
        if (u.qr) {
          this.clearQR()
          const serial = this.qrSerial
          void QRCode.toDataURL(u.qr, { width: 300, margin: 3 })
            .then((qr) => {
              if (v !== this.version || serial !== this.qrSerial) return
              this.qr = qr
              this.publish('Esperando escaneo')
              this.expiry = setTimeout(() => {
                this.clearQR()
                this.publish('Esperando renovación')
              }, 20000)
            })
            .catch(() => this.fail('Error de QR'))
        }
        if (u.connection === 'open') {
          this.clearQR()
          this.account = sock.user?.name || sock.user?.id || ''
          this.attempt = 0
          this.publish('Conectado')
        }
        if (u.connection === 'close') {
          this.version++
          this.socket = undefined
          this.account = ''
          this.clearQR()
          const code =
            (u.lastDisconnect?.error as { output?: { statusCode: number } })
              ?.output?.statusCode || 0
          if (terminal.has(code)) {
            this.publish('Sesión interrumpida')
            if (code === DisconnectReason.loggedOut) {
              this.publish('Desvinculado')
              this.pending = this.pending
                .then(() =>
                  db.entry.deleteMany({ where: { scope: 'wa-auth' } })
                )
                .catch(() => this.fail('Error al limpiar sesión'))
            }
          } else if (this.attempt < 6) {
            this.publish('Reconectando')
            this.timer = setTimeout(
              () => {
                void this.start().catch(() => this.fail('Error de reconexión'))
              },
              Math.min(60000, 1000 * 2 ** this.attempt++)
            )
          } else this.publish('Reconexión pausada')
        }
      })
      this.emit('socket', sock)
    } catch (e) {
      if (v === this.version) this.fail('Error de conexión')
      throw e
    }
  }
  private fail(message: string) {
    this.publish(message)
    void audit('sistema', 'error', message).catch(() => {})
  }
  async stop(revoke = false) {
    clearTimeout(this.timer)
    this.version++
    this.clearQR()
    const sock = this.socket
    this.socket = undefined
    this.account = ''
    this.attempt = 0
    try {
      if (revoke && sock?.user) await sock.logout()
    } finally {
      sock?.end(undefined)
      await this.pending
      if (revoke) await db.entry.deleteMany({ where: { scope: 'wa-auth' } })
      this.publish('Desconectado')
    }
  }
  async restart() {
    await this.stop()
    await this.start()
  }
}
