import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'trivia',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Inicia o responde una pregunta.',
  cooldown: 2,
  run: game
} satisfies Command
