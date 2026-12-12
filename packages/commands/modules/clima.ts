import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'clima',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Lee la temperatura y el viento por ciudad.',
  cooldown: 2,
  run: utility
} satisfies Command
