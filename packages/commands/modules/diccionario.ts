import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'diccionario',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Consulta la palabra en el diccionario de la RAE.',
  cooldown: 2,
  run: utility
} satisfies Command
