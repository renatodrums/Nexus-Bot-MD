import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'nivel',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta tu nivel.',
  cooldown: 2,
  run: economy
} satisfies Command
