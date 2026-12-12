import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'comprar',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Compra por identificador de personaje.',
  cooldown: 2,
  run: economy
} satisfies Command
