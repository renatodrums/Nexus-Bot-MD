import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'borrarmemoria',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Elimina el historial de IA del chat.',
  cooldown: 5,
  run: ai
} satisfies Command
