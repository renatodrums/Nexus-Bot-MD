import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'filtro',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Define palabras ofensivas separadas por comas.',
  cooldown: 2,
  run: moderate
} satisfies Command
