import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'antilink',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Activa o desactiva la revisión de enlaces con si o no.',
  cooldown: 2,
  run: moderate
} satisfies Command
