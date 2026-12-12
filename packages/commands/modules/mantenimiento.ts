import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'mantenimiento',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Usa si o no para pausar el servicio a participantes.',
  cooldown: 2,
  run: owner
} satisfies Command
