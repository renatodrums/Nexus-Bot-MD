import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'audio',
  aliases: ['mp3'],
  category: 'Multimedia',
  role: 'usuario',
  help: 'Extrae el audio como MP3.',
  cooldown: 2,
  run: media
} satisfies Command
