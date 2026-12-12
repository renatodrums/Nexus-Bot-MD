import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'cerrargrupo',
  aliases: [],
  category: 'Administración',
  role: 'admin',
  help: 'Limita los mensajes a administradores.',
  cooldown: 2,
  run: moderate
} satisfies Command
