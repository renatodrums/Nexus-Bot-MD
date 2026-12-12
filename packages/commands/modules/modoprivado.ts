import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'modoprivado',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Restringe los comandos al propietario.',
  cooldown: 2,
  run: owner
} satisfies Command
