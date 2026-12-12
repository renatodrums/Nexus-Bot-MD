import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'setprefijo',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Configura entre uno y tres caracteres.',
  cooldown: 2,
  run: owner
} satisfies Command
