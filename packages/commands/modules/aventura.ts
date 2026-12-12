import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'aventura',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Explora una aventura de texto.',
  cooldown: 2,
  run: game
} satisfies Command
