import type { Command } from '../../core'
import { game } from '../../games'
export default {
  name: 'adivinapersonaje',
  aliases: [],
  category: 'Minijuegos',
  role: 'usuario',
  help: 'Identifica un personaje por su pista.',
  cooldown: 2,
  run: game
} satisfies Command
