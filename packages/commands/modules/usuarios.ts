import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'usuarios',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Cuenta los usuarios activos registrados.',
  cooldown: 2,
  run: owner
} satisfies Command
