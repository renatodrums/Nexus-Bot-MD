import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'emojimix',
  aliases: [],
  category: 'Stickers',
  role: 'usuario',
  help: 'Combina varios emojis en un sticker de texto.',
  cooldown: 2,
  run: media
} satisfies Command
