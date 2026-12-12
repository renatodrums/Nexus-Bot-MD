import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'estado',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Consulta el estado del bot.',
  cooldown: 2,
  run: owner
} satisfies Command
