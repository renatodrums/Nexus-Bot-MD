import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { EventEmitter } from 'node:events'
import { randomBytes } from 'node:crypto'
import { Connection } from '../packages/whatsapp/connection'
import { authState } from '../packages/whatsapp/auth'
import { db, get, put } from '../packages/database'
import { seal, open } from '../packages/security'
import { permitted, groupDefaults, type Context } from '../packages/core'
import { detect } from '../packages/moderation'
import { register, registry } from '../packages/commands/registry'
import { economy } from '../packages/economy'
import { game, winner } from '../packages/games'
import { receive } from '../apps/bot'
import { calc } from '../packages/commands/tools'
import type { WASocket } from '@whiskeysockets/baileys'
const key = randomBytes(32)
beforeEach(async () => {
  await db.entry.deleteMany()
  await db.event.deleteMany()
  await register()
})
afterAll(() => db.$disconnect())
function socket() {
  const ev = new EventEmitter(),
    sendMessage = vi.fn(async () => ({}))
  const sock = {
    ev,
    user: { id: '1111@s.whatsapp.net' },
    end: vi.fn(),
    logout: vi.fn(),
    sendMessage,
    groupMetadata: vi.fn(async () => ({
      participants: [{ id: '2222@s.whatsapp.net' }]
    })),
    groupParticipantsUpdate: vi.fn()
  }
  return { sock: sock as unknown as WASocket, ev, sendMessage, raw: sock }
}
function ctx(k: string, chat = '1010@g.us') {
  return {
    chat,
    user: '2222@s.whatsapp.net',
    name: 'Sol',
    prefix: '#',
    cmd: k,
    args: '',
    target: '',
    meta: { participants: [] },
    reply: vi.fn()
  } as unknown as Context
}
describe('Adaptador simulado y almacenamiento real SQLite', () => {
  it('genera imágenes QR desde eventos, renueva el código y lo borra al conectar', async () => {
    const { sock, ev } = socket(),
      conn = new Connection(key, () => sock)
    await conn.start()
    ev.emit('connection.update', { qr: 'dato uno' })
    await vi.waitFor(() => expect(conn.qr).toMatch(/^data:image\/png/))
    const first = conn.qr
    ev.emit('connection.update', { qr: 'dato dos' })
    await vi.waitFor(() => expect(conn.qr && conn.qr !== first).toBe(true))
    ev.emit('connection.update', { connection: 'open' })
    expect(conn.status).toBe('Conectado')
    expect(conn.qr).toBe('')
    await conn.stop()
  })
  it('borra el QR vencido aunque no llegue otro', async () => {
    const { sock, ev } = socket(),
      conn = new Connection(key, () => sock)
    await conn.start()
    vi.useFakeTimers()
    try {
      ev.emit('connection.update', { qr: 'temporal' })
      await vi.waitFor(() => expect(conn.qr).toBeTruthy())
      await vi.advanceTimersByTimeAsync(21000)
      expect(conn.qr).toBe('')
    } finally {
      vi.useRealTimers()
      await conn.stop()
    }
  })
  it('reconecta tras pérdida temporal y detiene reintentos tras desvinculación', async () => {
    const a = socket(),
      b = socket(),
      factory = vi.fn().mockReturnValueOnce(a.sock).mockReturnValueOnce(b.sock),
      conn = new Connection(key, factory)
    await conn.start()
    a.ev.emit('connection.update', {
      connection: 'close',
      lastDisconnect: { error: { output: { statusCode: 408 } } }
    })
    await vi.waitFor(() => expect(factory).toHaveBeenCalledTimes(2), {
      timeout: 4000
    })
    b.ev.emit('connection.update', {
      connection: 'close',
      lastDisconnect: { error: { output: { statusCode: 401 } } }
    })
    expect(conn.status).toBe('Desvinculado')
    await conn.stop()
  })
  it('restaura credenciales y claves Signal cifradas entre instancias', async () => {
    const a = await authState(key)
    await a.save()
    await a.state.keys.set({
      'pre-key': { '7': a.state.creds.signedIdentityKey }
    })
    const b = await authState(key)
    expect(b.state.creds.noiseKey.private).toEqual(
      a.state.creds.noiseKey.private
    )
    expect((await b.state.keys.get('pre-key', ['7']))['7']).toEqual(
      a.state.creds.signedIdentityKey
    )
    expect(
      (await db.entry.findMany()).every((r) => !r.value.includes('private'))
    ).toBe(true)
    await expect(authState(randomBytes(32))).rejects.toThrow()
  })
})
describe('Autorización y recepción', () => {
  it('separa roles y conserva alias', () => {
    expect(permitted('propietario', false, true)).toBe(false)
    expect(permitted('admin', true, false)).toBe(false)
    expect(registry.get('s')).toBe(registry.get('sticker'))
  })
  it('ignora chats no autorizados, procesa menú y rechaza moderación sin permisos', async () => {
    const { sock, sendMessage, raw } = socket(),
      jid = '1010@g.us',
      msg = (text: string, id: string) => ({
        key: { remoteJid: jid, participant: '2222@s.whatsapp.net', id },
        message: { conversation: text }
      })
    await receive(sock, msg('#menu', 'a'), vi.fn())
    expect(sendMessage).not.toHaveBeenCalled()
    await put('chats', jid, { authorized: true })
    await receive(sock, msg('#menu', 'b'), vi.fn())
    expect(sendMessage.mock.calls.at(-1)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          text: expect.stringContaining('NEXUS BOT MD')
        })
      ])
    )
    await receive(sock, msg('#kick', 'c'), vi.fn())
    expect(raw.groupParticipantsUpdate).not.toHaveBeenCalled()
    expect(sendMessage.mock.calls.at(-1)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ text: expect.stringContaining('permisos') })
      ])
    )
  })
  it('muestra ayuda por alias en grupos autorizados aunque falle la consulta de permisos', async () => {
    const { sock, sendMessage, raw } = socket()
    const jid = '3030@g.us'
    await put('chats', jid, { authorized: true })
    raw.groupMetadata.mockRejectedValue(new Error('Grupo temporalmente inaccesible'))
    await receive(sock, {
      key: { remoteJid: jid, participant: '2222@s.whatsapp.net', id: 'help-1' },
      message: { conversation: '#ayuda #s' }
    }, vi.fn())
    expect(sendMessage.mock.calls.at(-1)).toEqual(expect.arrayContaining([
      expect.objectContaining({ text: expect.stringContaining('#sticker ·') })
    ]))

    raw.groupMetadata.mockResolvedValue({ participants: [{ id: '4444@s.whatsapp.net' }] })
    await receive(sock, {
      key: { remoteJid: jid, participant: '4444@s.whatsapp.net', id: 'help-2' },
      message: { conversation: '#ayuda kick' }
    }, vi.fn())
    expect(sendMessage.mock.calls.at(-1)).toEqual(expect.arrayContaining([
      expect.objectContaining({ text: expect.stringContaining('No encontré comandos disponibles') })
    ]))
  })

  it('aplica filtros y antispam por grupo', () => {
    const cfg = { ...groupDefaults, antilink: true }
    expect(detect('a', 'u', 'https://ejemplo.org', cfg)).toContain('Enlace')
    expect(detect('b', 'u', 'https://ejemplo.org', groupDefaults)).toBe('')
    for (let i = 0; i < 3; i++) detect('a', 'u', 'igual', cfg)
    expect(detect('a', 'u', 'igual', cfg)).toContain('repetidos')
    expect(detect('b', 'u', 'igual', cfg)).toBe('')
  })
  it('rechaza manipulación del cifrado autenticado', () => {
    const b = Buffer.from(seal('secreto', key), 'base64')
    b[13] ^= 1
    expect(() => open(b.toString('base64'), key)).toThrow()
  })
})
describe('Economía, juegos y herramientas', () => {
  it('recompensa una vez al día y aísla saldos entre grupos', async () => {
    await economy(ctx('daily'))
    await expect(economy(ctx('daily'))).rejects.toThrow(/Ya recibiste/)
    expect(await economy(ctx('saldo', '2020@g.us'))).toContain('0 Nexus')
    expect(await economy(ctx('saldo'))).toContain('30 Nexus')
  })
  it('hace transferencias atómicas y rechaza cantidades negativas', async () => {
    const c = ctx('daily')
    await economy(c)
    Object.assign(c, {
      cmd: 'transferir',
      target: '3@lid',
      meta: { participants: [{ id: '3@lid' }] },
      args: '15 @3'
    })
    await economy(c)
    expect(
      await get('perfiles:' + c.chat, '3@lid', { coins: 0 })
    ).toMatchObject({ coins: 15 })
    c.args = '-2 @3'
    await expect(economy(c)).rejects.toThrow()
  })
  it('mantiene partidas separadas y detecta tres en raya', async () => {
    expect(winner(['X', '', '', 'X', '', '', 'X', '', ''])).toBe(true)
    const a = ctx('aventura')
    await game(a)
    a.args = 'tomar llave'
    expect(await game(a)).toContain('Abrir puerta')
    expect(await game(ctx('aventura', '2020@g.us'))).toContain('piedra')
    a.args = 'abrir puerta'
    expect(await game(a)).toContain('Ganaste')
  })
  it('calcula operaciones acotadas', () => {
    expect(calc('12 × 3')).toBe('36')
    expect(() => calc('1/0')).toThrow()
    expect(() => calc('a(1)')).toThrow()
  })
})

describe('Respuestas de WhatsApp', () => {
  it('distingue la recompensa del saldo y anuncia a Lira solo al desbloquearla', async () => {
    const c = ctx('daily')
    const reward = await economy(c)
    expect(reward).toContain('Ganaste 30 Nexus Coins y 10 XP')
    expect(reward).toContain('desbloqueaste a Lira')
    expect(await economy(ctx('saldo'))).toBe('Saldo · 30 Nexus Coins')
    const earned = await economy(ctx('trabajar'))
    expect(earned).toContain('Saldo · 40 Nexus Coins')
    expect(earned).not.toContain('desbloqueaste')
  })

  it('usa el prefijo activo en las instrucciones y presenta los ajustes en español', async () => {
    const c = ctx('juegos')
    c.prefix = '!'
    expect(await game(c)).toContain('!adivina 42')
    c.cmd = 'misiones'
    expect(await economy(c)).toContain('!daily')
    c.cmd = 'configgrupo'
    const summary = await registry.get(c.cmd)!.run(c)
    expect(summary).toContain('Revisión de enlaces desactivada')
    expect(summary).not.toContain('antilink')
  })
})
