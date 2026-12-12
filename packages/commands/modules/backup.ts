import type { Command } from '../../core'
import { owner } from '../owner'
export default {
  name: 'backup',
  aliases: [],
  category: 'Propietario',
  role: 'propietario',
  help: 'Recibe una copia privada de los datos de la aplicación.',
  cooldown: 2,
  run: owner
} satisfies Command
