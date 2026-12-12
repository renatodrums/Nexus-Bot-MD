import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'encuesta',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Escribe pregunta | A | B para abrir una votación.',
  cooldown: 2,
  run: utility
} satisfies Command
