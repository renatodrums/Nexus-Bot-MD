import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'qr',
  aliases: [],
  category: 'Multimedia',
  role: 'usuario',
  help: 'Genera un código QR con tu texto.',
  cooldown: 2,
  run: media
} satisfies Command
