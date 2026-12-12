import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'ranking',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta la clasificación local.',
  cooldown: 2,
  run: economy
} satisfies Command
