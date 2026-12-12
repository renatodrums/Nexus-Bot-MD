import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'setautor',
  aliases: [],
  category: 'Stickers',
  role: 'usuario',
  help: 'Configura el autor del paquete.',
  cooldown: 2,
  run: media
} satisfies Command
