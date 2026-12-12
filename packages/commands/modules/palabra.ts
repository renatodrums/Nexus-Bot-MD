import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'palabra',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Ordena las letras.',
  cooldown: 2,
  run: game
} satisfies Command
