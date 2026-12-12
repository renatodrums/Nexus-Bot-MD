import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'kick',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Retira a la persona mencionada.',
  cooldown: 2,
  run: moderate
} satisfies Command
