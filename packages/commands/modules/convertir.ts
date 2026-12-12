import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'convertir',
  aliases: [],
  category: 'Multimedia',
  role: 'usuario',
  help: 'Convierte una imagen a JPEG o un video a MP4.',
  cooldown: 2,
  run: media
} satisfies Command
