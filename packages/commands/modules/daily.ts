import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'daily',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Recoge la recompensa diaria.',
  cooldown: 2,
  run: economy
} satisfies Command
