import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'colecciones',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Consulta la clasificación de álbumes.',
  cooldown: 2,
  run: economy
} satisfies Command
