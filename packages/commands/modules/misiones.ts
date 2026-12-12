import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'misiones',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta la misión diaria.',
  cooldown: 2,
  run: economy
} satisfies Command
