import type { Command } from '../../core'
import { menu } from '../menu'
export default {
  name: 'menu',
  aliases: ['ayuda'],
  category: 'Configuración',
  role: 'usuario',
  help: 'Consulta el menú o escribe un comando, alias o categoría.',
  cooldown: 2,
  run: menu
} satisfies Command
