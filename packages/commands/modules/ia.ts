import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'ia',
  aliases: ['gemini', 'pregunta'],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Consulta a Gemini en privado.',
  cooldown: 5,
  run: ai
} satisfies Command
