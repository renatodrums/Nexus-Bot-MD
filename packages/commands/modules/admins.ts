import type { Command } from '../../core'
import { moderate } from '../../moderation'
export default {
  name: 'admins',
  aliases: [],
  category: 'Administración',
  role: 'usuario',
  help: 'Consulta los administradores actuales.',
  cooldown: 2,
  run: moderate
} satisfies Command
