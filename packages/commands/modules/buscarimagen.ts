import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'buscarimagen',
  aliases: [],
  category: 'Multimedia',
  role: 'usuario',
  help: 'Busca imágenes en Wikimedia Commons.',
  cooldown: 2,
  run: media
} satisfies Command
