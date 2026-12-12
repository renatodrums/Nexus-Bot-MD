import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'warn',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Agrega una advertencia a la persona mencionada.',
  cooldown: 2,
  run: moderate
} satisfies Command
