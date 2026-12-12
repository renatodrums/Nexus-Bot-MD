import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'setnombre',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Actualiza el nombre de la cuenta y del bot.',
  cooldown: 2,
  run: owner
} satisfies Command
