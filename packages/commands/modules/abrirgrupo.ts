import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'abrirgrupo',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Permite escribir a todos los participantes.',
  cooldown: 2,
  run: moderate
} satisfies Command
