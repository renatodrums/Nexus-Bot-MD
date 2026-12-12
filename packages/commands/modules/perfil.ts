import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'perfil',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta tu perfil del chat.',
  cooldown: 2,
  run: economy
} satisfies Command
