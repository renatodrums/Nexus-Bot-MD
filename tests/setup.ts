import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
export default function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'nexus-vitest-'))
  process.env.DATABASE_URL = 'file:' + join(dir, 'test.db')
  execFileSync(process.execPath, ['scripts/database.mjs', '--apply'], {
    stdio: 'pipe'
  })
  return () => {
    rmSync(dir, { recursive: true, force: true })
  }
}
