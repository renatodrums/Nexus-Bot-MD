import type { Command } from '../../core'
import { economy } from '../../economy'
export default {
  name: 'trabajar',
  aliases: [],
  category: 'Economía',
  role: 'usuario',
  help: 'Gana monedas y experiencia una vez por minuto.',
  cooldown: 2,
  run: economy
} satisfies Command
