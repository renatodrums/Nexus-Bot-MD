import type { Command } from '../../core'
import { ai } from '../../ai'
export default {
  name: 'explicar',
  aliases: [],
  category: 'Inteligencia artificial',
  role: 'usuario',
  help: 'Explica un ejercicio paso a paso.',
  cooldown: 5,
  run: ai
} satisfies Command
