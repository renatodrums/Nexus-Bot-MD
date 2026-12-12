import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'recordatorio',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Guarda un aviso, por ejemplo 15min estudiar.',
  cooldown: 2,
  run: utility
} satisfies Command
