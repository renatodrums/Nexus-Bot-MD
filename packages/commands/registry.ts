import { readdirSync } from 'node:fs'
import type { Command } from '../core'
export const commands: Command[] = []
export const registry = new Map<string, Command>()
export async function register() {
  if (commands.length) return
  for (const file of readdirSync(new URL('./modules/', import.meta.url))
    .filter((f) => f.endsWith('.ts'))
    .sort()) {
    const { default: cmd } = (await import('./modules/' + file)) as {
      default: Command
    }
    for (const name of [cmd.name, ...cmd.aliases]) {
      if (registry.has(name)) throw Error('Comando repetido: ' + name)
      registry.set(name, cmd)
    }
    commands.push(cmd)
  }
}
