import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'reglas',
  aliases: [],
  category: 'Administración',
  role: 'usuario',
  help: 'Lee las reglas de este grupo.',
  cooldown: 2,
  run: moderate
} satisfies Command
