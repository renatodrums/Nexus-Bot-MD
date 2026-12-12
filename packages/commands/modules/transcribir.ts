import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'transcribir',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Transcribe tu archivo de audio autorizado.',
  cooldown: 5,
  run: ai
} satisfies Command
