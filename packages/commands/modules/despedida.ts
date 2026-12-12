import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'despedida',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Guarda el mensaje de salida, o usa quitar.',
  cooldown: 2,
  run: moderate
} satisfies Command
