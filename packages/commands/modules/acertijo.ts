import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'acertijo',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Resuelve un acertijo.',
  cooldown: 2,
  run: game
} satisfies Command
