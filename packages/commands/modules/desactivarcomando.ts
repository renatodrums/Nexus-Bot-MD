import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'desactivarcomando',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Desactiva un comando por nombre.',
  cooldown: 2,
  run: owner
} satisfies Command
