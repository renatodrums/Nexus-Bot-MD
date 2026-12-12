import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'notas',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'En privado, agrega texto, consulta sin argumentos o usa borrar.',
  cooldown: 2,
  run: utility
} satisfies Command
