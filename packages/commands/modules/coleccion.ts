import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'coleccion',
  aliases: ['album'],
  category: 'Personajes',
  role: 'usuario',
  help: 'Abre tu álbum.',
  cooldown: 2,
  run: economy
} satisfies Command
