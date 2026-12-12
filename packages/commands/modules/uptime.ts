import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'uptime',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Consulta el tiempo activo.',
  cooldown: 2,
  run: owner
} satisfies Command
