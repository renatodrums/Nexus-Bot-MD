import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'matematicas',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Practica multiplicaciones.',
  cooldown: 2,
  run: game
} satisfies Command
