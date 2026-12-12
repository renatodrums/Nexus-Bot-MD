import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'bienvenida',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Guarda el saludo de entrada, o usa quitar.',
  cooldown: 2,
  run: moderate
} satisfies Command
