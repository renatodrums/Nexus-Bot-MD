import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'setreglas',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Guarda el texto de las reglas.',
  cooldown: 2,
  run: moderate
} satisfies Command
