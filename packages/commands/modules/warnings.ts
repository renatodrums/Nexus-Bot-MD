import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'warnings',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Consulta las advertencias de la persona mencionada.',
  cooldown: 2,
  run: moderate
} satisfies Command
