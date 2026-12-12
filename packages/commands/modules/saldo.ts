import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'saldo',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta tus Nexus Coins.',
  cooldown: 2,
  run: economy
} satisfies Command
