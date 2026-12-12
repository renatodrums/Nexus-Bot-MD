import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'setpack',
  aliases: [],
  category: 'Stickers',
  role: 'usuario',
  help: 'Configura el nombre del paquete.',
  cooldown: 2,
  run: media
} satisfies Command
