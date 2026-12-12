import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { chromium } from 'playwright-core'
import { io } from 'socket.io-client'
const dir = mkdtempSync(join(tmpdir(), 'nexus-panel-')),
  probe = createServer()
await new Promise((r) => probe.listen(0, '127.0.0.1', r))
const port = probe.address().port
await new Promise((r) => probe.close(r))
const origin = 'http://127.0.0.1:' + port,
  env = {
    ...process.env,
    DATABASE_URL: 'file:' + join(dir, 'panel.db'),
    PORT: String(port),
    BIND_ADDRESS: '127.0.0.1',
    PUBLIC_ORIGIN: origin,
    NODE_ENV: 'test',
    OWNER_PASSWORD: randomBytes(24).toString('hex'),
    SESSION_KEY: randomBytes(32).toString('base64')
  }
let proc, browser
try {
  execFileSync(process.execPath, ['scripts/database.mjs', '--apply'], {
    env,
    stdio: 'pipe'
  })
  proc = spawn(process.execPath, ['--import', 'tsx', 'apps/api/server.ts'], {
    env,
    stdio: ['ignore', 'inherit', 'inherit']
  })
  for (let n = 0; n < 60; n++) {
    if ((await fetch(origin + '/health').catch(() => null))?.ok) break
    await new Promise((r) => setTimeout(r, 250))
  }
  assert.equal((await fetch(origin + '/api/panel')).status, 401)
  assert.equal(
    (
      await fetch(origin + '/api/login', {
        method: 'POST',
        headers: {
          origin: 'https://otro.invalid',
          'content-type': 'application/json'
        },
        body: '{}'
      })
    ).status,
    403
  )
  const stranger = io(origin, { reconnection: false, timeout: 3000 })
  await once(stranger, 'connect_error')
  stranger.close()
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage']
  })
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(origin)
  await page.getByLabel('Contraseña', { exact: true }).fill(env.OWNER_PASSWORD)
  await page.getByRole('button', { name: 'Entrar al panel' }).click()
  await page.getByRole('heading', { name: 'Inicio', exact: true }).waitFor()
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  )
  const nav = async (name) => {
    if (await page.getByLabel('Abrir navegación').isVisible())
      await page.getByLabel('Abrir navegación').click()
    await page.locator('nav').getByRole('button', { name, exact: true }).click()
    await page.getByRole('heading', { name, exact: true, level: 1 }).waitFor()
  }
  await nav('Conectar WhatsApp')
  assert.equal(await page.locator('img.qr').count(), 0)
  await nav('Grupos')
  await page.getByLabel('Identificador del chat').fill('10001@g.us')
  await page.getByText('Editar chat', { exact: true }).click()
  await page.getByLabel('Autorizar este chat').check()
  await page.getByRole('button', { name: 'Guardar chat' }).click()
  await page.getByRole('status').getByText('Cambios guardados.').waitFor()
  await nav('Configuración')
  await page.getByLabel('Prefijo').fill('!')
  await page.getByText('Guardar configuración').click()
  await page.getByRole('status').waitFor()
  await page.setViewportSize({ width: 1366, height: 900 })
  await nav('Comandos')
  await page.getByLabel('Buscar comandos').fill('calculadora')
  await page.getByText('!calculadora', { exact: true }).waitFor()
  for (const name of [
    'Panel de control',
    'Usuarios',
    'Inteligencia artificial',
    'Economía',
    'Personajes',
    'Minijuegos',
    'Seguridad',
    'Documentación'
  ])
    await nav(name)
  await nav('Seguridad')
  const download = page.waitForEvent('download')
  await page.getByText('Descargar respaldo').click()
  assert.equal((await download).suggestedFilename(), 'nexus-datos.json')
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click()
  await page.getByRole('heading', { name: 'Acceso al panel' }).waitFor()
  assert.equal((await page.request.get(origin + '/api/panel')).status(), 401)
  assert.deepEqual(errors, [])
  console.log(
    'Panel verificado en Chromium a 390×844 y 1366×900. Acceso, origen, Socket.IO privado, chats, prefijo, búsqueda, respaldo y cierre de sesión correctos.'
  )
} finally {
  await browser?.close()
  if (proc && proc.exitCode === null) {
    const done = once(proc, 'exit')
    proc.kill('SIGTERM')
    await done
  }
  rmSync(dir, { recursive: true, force: true })
}
