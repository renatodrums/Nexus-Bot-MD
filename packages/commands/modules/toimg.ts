import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'toimg',
  aliases: [],
  category: 'Stickers',
  role: 'usuario',
  help: 'Convierte un sticker en imagen.',
  cooldown: 2,
  run: media
} satisfies Command
