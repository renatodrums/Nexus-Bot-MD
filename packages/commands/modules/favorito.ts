import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'favorito',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Elige tu personaje favorito.',
  cooldown: 2,
  run: economy
} satisfies Command
