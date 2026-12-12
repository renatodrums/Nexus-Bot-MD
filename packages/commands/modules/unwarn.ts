import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'unwarn',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Quita una advertencia.',
  cooldown: 2,
  run: moderate
} satisfies Command
