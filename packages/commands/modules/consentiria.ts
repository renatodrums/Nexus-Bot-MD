import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'consentiria',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Acepta o revoca el envío de consultas a Gemini con si o no.',
  cooldown: 5,
  run: ai
} satisfies Command
