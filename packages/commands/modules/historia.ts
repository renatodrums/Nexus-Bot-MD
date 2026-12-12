import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'historia',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Genera una historia a partir de un tema.',
  cooldown: 5,
  run: ai
} satisfies Command
