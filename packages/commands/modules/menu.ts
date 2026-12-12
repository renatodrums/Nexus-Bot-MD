import type { Command } from '../../core'
import { menu } from '../menu'
export default {
  name: 'menu',
  aliases: [],
  category: 'Configuración',
  role: 'usuario',
  help: 'Consulta el menú o escribe el nombre de una categoría.',
  cooldown: 2,
  run: menu
} satisfies Command
