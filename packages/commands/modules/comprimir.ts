import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'comprimir',
  aliases: [],
  category: 'Multimedia',
  role: 'usuario',
  help: 'Reduce la resolución del archivo.',
  cooldown: 2,
  run: media
} satisfies Command
