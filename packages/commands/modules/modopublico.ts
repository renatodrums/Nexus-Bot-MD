import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'modopublico',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Permite comandos en chats autorizados.',
  cooldown: 2,
  run: owner
} satisfies Command
