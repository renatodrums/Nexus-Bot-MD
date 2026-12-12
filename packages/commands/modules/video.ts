import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'video',
  aliases: ['mp4'],
  category: 'Multimedia',
  role: 'usuario',
  help: 'Convierte el archivo a MP4.',
  cooldown: 2,
  run: media
} satisfies Command
