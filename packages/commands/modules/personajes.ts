import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'personajes',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Lista los personajes originales.',
  cooldown: 2,
  run: economy
} satisfies Command
