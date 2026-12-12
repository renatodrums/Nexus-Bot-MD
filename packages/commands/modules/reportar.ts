import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'reportar',
  aliases: [],
  category: 'Administración',
  role: 'usuario',
  help: 'Envía un motivo a revisión humana.',
  cooldown: 2,
  run: moderate
} satisfies Command
