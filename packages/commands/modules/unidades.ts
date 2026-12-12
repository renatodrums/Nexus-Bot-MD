import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'unidades',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Convierte unidades, por ejemplo 2 km m.',
  cooldown: 2,
  run: utility
} satisfies Command
