import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'resumir',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Resume tu texto.',
  cooldown: 5,
  run: ai
} satisfies Command
