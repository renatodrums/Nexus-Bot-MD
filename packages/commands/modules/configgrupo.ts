import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'configgrupo',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Consulta los ajustes locales.',
  cooldown: 2,
  run: moderate
} satisfies Command
