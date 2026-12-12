import type { Command } from '../../core'
import { media } from '../../media'
export default {
  name: 'togif',
  aliases: [],
  category: 'Stickers',
  role: 'usuario',
  help: 'Envía una animación compatible con WhatsApp.',
  cooldown: 2,
  run: media
} satisfies Command
