import type { Command } from '../../core'
import { economy } from '../../characters'
export default {
  name: 'evento',
  aliases: [],
  category: 'Personajes',
  role: 'usuario',
  help: 'Los viernes (UTC), recoge a Orbe en el encuentro de cartógrafos.',
  cooldown: 2,
  run: economy
} satisfies Command
