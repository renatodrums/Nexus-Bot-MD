import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'adivina',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Adivina un número del 1 al 100.',
  cooldown: 2,
  run: game
} satisfies Command
