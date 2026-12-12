import type { Command } from '../../core'
import { utility } from '../tools'
export default {
  name: 'temporizador',
  aliases: [],
  category: 'Herramientas',
  role: 'usuario',
  help: 'Programa una cuenta regresiva, por ejemplo 30s.',
  cooldown: 2,
  run: utility
} satisfies Command
