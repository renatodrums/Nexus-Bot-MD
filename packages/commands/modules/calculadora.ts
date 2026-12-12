import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'calculadora',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Calcula una operación, por ejemplo 12 * 4.',
  cooldown: 2,
  run: utility
} satisfies Command
