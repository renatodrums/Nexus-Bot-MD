import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'personaje',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Consulta un personaje por identificador.',
  cooldown: 2,
  run: economy
} satisfies Command
