import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'tictactoe',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Invita con una mención, luego elige casilla del 1 al 9.',
  cooldown: 2,
  run: game
} satisfies Command
