import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'ping',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Mide el tiempo desde el envío.',
  cooldown: 2,
  run: owner
} satisfies Command
