import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'ppt',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Elige piedra, papel o tijera.',
  cooldown: 2,
  run: game
} satisfies Command
