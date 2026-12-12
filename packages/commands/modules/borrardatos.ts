import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'borrardatos',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Elimina tus datos personales con confirmar.',
  cooldown: 2,
  run: utility
} satisfies Command
