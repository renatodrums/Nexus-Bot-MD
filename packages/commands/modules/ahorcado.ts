import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'ahorcado',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Inicia o responde con una letra.',
  cooldown: 2,
  run: game
} satisfies Command
