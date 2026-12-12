import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'inventario',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta tu inventario.',
  cooldown: 2,
  run: economy
} satisfies Command
