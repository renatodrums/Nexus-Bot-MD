import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'sticker',
  aliases: ['s'],
  category: 'Stickers',
  role: 'usuario',
  help: 'Convierte imágenes o videos cortos en stickers.',
  cooldown: 2,
  run: media
} satisfies Command
