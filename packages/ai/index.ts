import { jidNormalizedUser } from '@whiskeysockets/baileys'
import { type Context, userScope, requireValue } from '../core'
import { get, put } from '../database'
import { attachment } from '../media'
export async function ai(c: Context) {
  const s = userScope(c),
    k = c.cmd
  if (k === 'borrarmemoria') {
    await put(s, 'memory', [])
    return 'Memoria eliminada.'
  }
  if (k === 'consentiria' || k === 'memoria') {
    requireValue(!c.meta, 'Configura tu consentimiento en privado.')
    requireValue(['si', 'no'].includes(c.args), 'Escribe ' + c.prefix + k + ' si para activar la opción o ' + c.prefix + k + ' no para desactivarla.')
    await put('consent:' + c.user, k, c.args === 'si')
    if (k === 'memoria' && c.args === 'no') await put(s, 'memory', [])
    if (k === 'memoria')
      return c.args === 'si' ? 'Activé la memoria para tus próximas consultas.' : 'Desactivé la memoria y borré el historial de este chat.'
    return c.args === 'si' ? 'Ya puedes enviar consultas a Gemini en este chat.' : 'Dejé de enviar tus consultas a Gemini.'
  }
  requireValue(!c.meta, 'Usa la IA en un chat privado autorizado.')
  requireValue(process.env.GEMINI_API_KEY, 'Gemini está desactivado.')
  requireValue(
    await get('consent:' + c.user, 'consentiria', false),
    'Para responderte, enviaré tu consulta a Gemini. Si estás de acuerdo, escribe ' + c.prefix + 'consentiria si.'
  )
  const history = await get<string[]>(s, 'memory', []),
    remember = await get('consent:' + c.user, 'memoria', false)
  const parts: (
    { text: string } | { inlineData: { mimeType: string; data: string } }
  )[] = [
    {
      text:
        'Responde en español latinoamericano. Tarea: ' +
        k +
        '\n' +
        (remember ? history.join('\n') : '') +
        '\n' +
        c.args
    }
  ]
  if (k === 'imagen' || k === 'transcribir') {
    const quoted = c.msg.message?.extendedTextMessage?.contextInfo
    requireValue(
      !quoted?.quotedMessage ||
        jidNormalizedUser(quoted.participant || undefined) === c.user,
      'Responde a un archivo propio o envíalo con el comando en el pie.'
    )
    const f = await attachment(c)
    requireValue(
      k === 'imagen'
        ? f.type === 'imageMessage'
        : f.type === 'audioMessage' || f.type === 'videoMessage',
      'Tipo de archivo incorrecto.'
    )
    parts.push({
      inlineData: {
        mimeType: f.mime.split(';')[0],
        data: f.data.toString('base64')
      }
    })
  } else requireValue(c.args, 'Escribe tu consulta después del comando.')
  const model = encodeURIComponent(
    process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  )
  const r = await fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' +
      model +
      ':generateContent',
    {
      method: 'POST',
      headers: {
        'x-goog-api-key': process.env.GEMINI_API_KEY!,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: 'Escribe en español latinoamericano natural y trata al usuario de tú. Responde primero a la pregunta concreta. Usa párrafos breves y listas solo si facilitan la lectura en WhatsApp. Para ejercicios, explica los pasos y el resultado. En traducciones y transcripciones, entrega directamente el texto solicitado, respetando el idioma de destino. Evita saludos repetidos y frases de relleno.'
          }]
        },
        contents: [{ parts }],
        generationConfig: { maxOutputTokens: 1000 }
      }),
      signal: AbortSignal.timeout(30000)
    }
  )
  requireValue(r.ok, 'Gemini no pudo responder en este momento.')
  const body = await r.json(),
    answer = String(
      body.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text || '')
        .join('') || 'Sin respuesta.'
    ).slice(0, 4000)
  if (remember)
    await put(
      s,
      'memory',
      [...history, c.args.slice(0, 500), answer.slice(0, 500)].slice(-6)
    )
  return answer
}
