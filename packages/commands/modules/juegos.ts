import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'juegos',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Muestra los juegos disponibles.',
  cooldown: 2,
  run: game
} satisfies Command
