import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'promote',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Otorga administración a un participante.',
  cooldown: 2,
  run: moderate
} satisfies Command
