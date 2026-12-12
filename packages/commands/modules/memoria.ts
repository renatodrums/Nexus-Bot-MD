import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'memoria',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Activa o desactiva el historial con si o no.',
  cooldown: 5,
  run: ai
} satisfies Command
