import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'transferir',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Indica cantidad y menciona al destinatario.',
  cooldown: 2,
  run: economy
} satisfies Command
