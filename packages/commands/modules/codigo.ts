import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'codigo',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Consulta sobre programación.',
  cooldown: 5,
  run: ai
} satisfies Command
