import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'estadisticas',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Cuenta los comandos ejecutados.',
  cooldown: 2,
  run: owner
} satisfies Command
