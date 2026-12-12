import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'setfoto',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Actualiza la foto con una imagen adjunta.',
  cooldown: 2,
  run: owner
} satisfies Command
