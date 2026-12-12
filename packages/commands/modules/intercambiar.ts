import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'intercambiar',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Escribe ofrecido solicitado @persona, o aceptar.',
  cooldown: 2,
  run: economy
} satisfies Command
