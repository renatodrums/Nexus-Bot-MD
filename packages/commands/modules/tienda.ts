import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'tienda',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Consulta precios fijos.',
  cooldown: 2,
  run: economy
} satisfies Command
