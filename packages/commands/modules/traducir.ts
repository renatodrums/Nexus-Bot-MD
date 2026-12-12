import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'traducir',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Especifica idioma de destino y texto.',
  cooldown: 5,
  run: ai
} satisfies Command
