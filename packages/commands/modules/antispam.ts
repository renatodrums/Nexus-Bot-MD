import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'antispam',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Activa o desactiva la detección de repeticiones con si o no.',
  cooldown: 2,
  run: moderate
} satisfies Command
