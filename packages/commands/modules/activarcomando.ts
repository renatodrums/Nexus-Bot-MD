import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'activarcomando',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Activa un comando por nombre.',
  cooldown: 2,
  run: owner
} satisfies Command
