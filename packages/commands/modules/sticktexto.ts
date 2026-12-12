import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'sticktexto',
  aliases: [],
  category: 'Stickers',
  role: 'usuario',
  help: 'Crea un sticker con un texto breve.',
  cooldown: 2,
  run: media
} satisfies Command
