import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'equipar',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Equipa un personaje de tu colección.',
  cooldown: 2,
  run: economy
} satisfies Command
