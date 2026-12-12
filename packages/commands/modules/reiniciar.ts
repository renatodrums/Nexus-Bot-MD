import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'reiniciar',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Reinicia la conexión del dispositivo.',
  cooldown: 2,
  run: owner
} satisfies Command
