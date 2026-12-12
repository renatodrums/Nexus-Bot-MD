import { type Context, requireValue, participant } from '../core'
import { get, put, atomic } from '../database'
import { randomInt } from 'node:crypto'
type Game = {
  answer: string
  question: string
  tries: number
  letters: string
  board: string[]
  players: string[]
  turn: number
  until: number
}
const questions: Record<string, string[][]> = {
  trivia: [
    [
      '¿Qué planeta tiene anillos visibles con un telescopio pequeño?',
      'saturno'
    ],
    ['¿Qué elemento tiene el símbolo Fe?', 'hierro']
  ],
  acertijo: [
    ['Tengo agujas y nunca coso. ¿Qué soy?', 'reloj'],
    ['Cuanto más me quitas, más grande soy.', 'hoyo']
  ],
  adivinapersonaje: [
    ['Soy la cartógrafa lunar del álbum.', 'lira'],
    ['Protejo las mareas.', 'orbe']
  ],
  aventura: [
    [
      'Una cueva tiene una puerta cerrada y una llave bajo una piedra. Escribe «tomar llave».',
      'tomar llave'
    ]
  ]
}
export function winner(b: string[]) {
  return [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ].some(([a, c, d]) => b[a] && b[a] === b[c] && b[a] === b[d])
}
export async function game(c: Context) {
  const k = c.cmd,
    a = c.args.toLowerCase().trim()
  if (k === 'juegos')
    return [
      '*Elige un juego*',
      '• Tres en raya · ' + c.prefix + 'tictactoe @persona',
      '• Piedra, papel o tijera · ' + c.prefix + 'ppt piedra',
      '• Ahorcado · ' + c.prefix + 'ahorcado',
      '• Preguntas · ' + c.prefix + 'trivia',
      '• Adivina el número · ' + c.prefix + 'adivina',
      '• Adivina el personaje · ' + c.prefix + 'adivinapersonaje',
      '• Ordena las letras · ' + c.prefix + 'palabra',
      '• Acertijos · ' + c.prefix + 'acertijo',
      '• Cálculo rápido · ' + c.prefix + 'matematicas',
      '• Aventura de texto · ' + c.prefix + 'aventura',
      '',
      'Para responder, repite el comando y agrega tu respuesta. Por ejemplo, ' + c.prefix + 'adivina 42.'
    ].join('\n')
  if (k === 'ppt') {
    const moves = ['piedra', 'papel', 'tijera']
    requireValue(moves.includes(a), 'Elige piedra, papel o tijera.')
    const n = randomInt(3),
      d = (moves.indexOf(a) - n + 3) % 3
    return (
      'Elegí ' +
      moves[n] +
      '. ' +
      ['Empate.', '¡Ganaste!', 'Gané esta ronda.'][d]
    )
  }
  const scope = 'partidas:' + c.chat,
    id = k === 'tictactoe' ? k : k + ':' + c.user
  return atomic(async (tx) => {
    let g = await get<Game | null>(scope, id, null, tx)
    if (!g || g.until < Date.now()) {
      const n = randomInt(2, 14),
        m = randomInt(2, 14),
        words = ['cometa', 'orbita', 'planeta', 'estrella']
      const pairs = questions[k],
        pair = pairs?.[randomInt(pairs.length)]
      g = {
        answer: pair?.[1] || '',
        question: pair?.[0] || '',
        tries: 0,
        letters: '',
        board: Array(9).fill(''),
        players: [c.user],
        turn: 0,
        until: Date.now() + 900000
      }
      if (k === 'tictactoe') {
        const other = participant(c)
        requireValue(other !== c.user, 'Menciona a otra persona.')
        g.players.push(other)
        g.question =
          'Tres en raya. Empieza quien invitó. Elige una casilla del 1 al 9.'
      }
      if (k === 'adivina') {
        g.answer = String(randomInt(1, 101))
        g.question = 'Adivina un número entre 1 y 100.'
      }
      if (k === 'matematicas') {
        g.answer = String(n * m)
        g.question = '¿Cuánto es ' + n + ' × ' + m + '?'
      }
      if (k === 'ahorcado' || k === 'palabra') {
        g.answer = words[randomInt(words.length)]
        g.question =
          k === 'ahorcado'
            ? 'Adivina una letra: ' + '_ '.repeat(g.answer.length)
            : 'Ordena estas letras: ' + [...g.answer].reverse().join(' ')
      }
      await put(scope, id, g, tx)
      return g.question
    }
    if (!a) return g.question
    if (k === 'tictactoe') {
      requireValue(
        g.players[g.turn] === c.user,
        'Es el turno de la otra persona.'
      )
      const pos = Number(a) - 1
      requireValue(
        Number.isInteger(pos) && pos >= 0 && pos < 9 && !g.board[pos],
        'Elige una casilla disponible.'
      )
      g.board[pos] = g.turn ? 'O' : 'X'
      g.turn = 1 - g.turn
      g.question = [0, 3, 6]
        .map((i) =>
          g!.board
            .slice(i, i + 3)
            .map((v, j) => v || String(i + j + 1))
            .join(' | ')
        )
        .join('\n')
      if (winner(g.board) || g.board.every(Boolean)) {
        await put(scope, id, null, tx)
        return g.question + '\n' + (winner(g.board) ? '¡Ganaste!' : 'Empate.')
      }
      await put(scope, id, g, tx)
      return g.question
    }
    if (k === 'aventura' && a === 'tomar llave' && a === g.answer) {
      g.question = 'Tienes la llave. ¿Abrir puerta o volver?'
      g.answer = 'abrir puerta'
      await put(scope, id, g, tx)
      return g.question
    }
    if (k === 'ahorcado' && a.length === 1) {
      requireValue(!g.letters.includes(a), 'Ya elegiste esa letra.')
      g.letters += a
      g.question = [...g.answer]
        .map((l) => (g!.letters.includes(l) ? l : '_'))
        .join(' ')
    }
    const solved =
      a === g.answer ||
      (k === 'ahorcado' && [...g.answer].every((l) => g!.letters.includes(l)))
    if (solved || ++g.tries >= 8) {
      await put(scope, id, null, tx)
      return solved
        ? '¡Ganaste la partida!'
        : 'Fin de la partida. Respuesta: ' + g.answer
    }
    await put(scope, id, g, tx)
    return k === 'adivina'
      ? Number(a) < Number(g.answer)
        ? 'Más alto.'
        : 'Más bajo.'
      : g.question + ' · Intentos restantes: ' + (8 - g.tries)
  })
}
