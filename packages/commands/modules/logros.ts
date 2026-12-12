import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'logros',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Revisa tus logros.',
  cooldown: 2,
  run: economy
} satisfies Command
