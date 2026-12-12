import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'imagen',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Analiza una imagen propia adjunta.',
  cooldown: 5,
  run: ai
} satisfies Command
