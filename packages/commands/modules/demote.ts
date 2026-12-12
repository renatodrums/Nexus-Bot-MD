import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'demote',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Retira la administración de un participante.',
  cooldown: 2,
  run: moderate
} satisfies Command
