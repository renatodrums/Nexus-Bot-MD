import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'pais',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Consulta capital y superficie por nombre de país.',
  cooldown: 2,
  run: utility
} satisfies Command
