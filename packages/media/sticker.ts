// RIFF usa largos little-endian y rellena los bloques impares a dos bytes.
function chunk(type: string, data: Buffer) {
  const out = Buffer.alloc(8 + data.length + (data.length % 2))
  out.write(type, 0, 'ascii')
  out.writeUInt32LE(data.length, 4)
  data.copy(out, 8)
  return out
}
export function stickerMetadata(
  webp: Buffer,
  pack: string,
  author: string,
  width: number,
  height: number
) {
  if (webp.toString('ascii', 8, 12) !== 'WEBP')
    throw Error('Contenedor de sticker inválido')
  const chunks: Buffer[] = []
  for (let i = 12; i + 8 <= webp.length;) {
    const size = webp.readUInt32LE(i + 4),
      end = i + 8 + size + (size % 2)
    if (end > webp.length) throw Error('WebP incompleto')
    if (webp.toString('ascii', i, i + 4) !== 'EXIF')
      chunks.push(Buffer.from(webp.subarray(i, end)))
    i = end
  }
  if (chunks[0]?.toString('ascii', 0, 4) !== 'VP8X') {
    const header = Buffer.alloc(10)
    header[0] = 0x10
    header.writeUIntLE(width - 1, 4, 3)
    header.writeUIntLE(height - 1, 7, 3)
    chunks.unshift(chunk('VP8X', header))
  }
  chunks[0][8] |= 8
  const json = Buffer.from(
    JSON.stringify({
      'sticker-pack-id': 'nexus-md',
      'sticker-pack-name': pack,
      'sticker-pack-publisher': author,
      emojis: []
    })
  )
  const exif = Buffer.from(
    '49492a00080000000100415707000000000016000000',
    'hex'
  )
  exif.writeUInt32LE(json.length, 14)
  const payload = Buffer.concat([
    Buffer.from('WEBP'),
    ...chunks,
    chunk('EXIF', Buffer.concat([exif, json]))
  ])
  const header = Buffer.alloc(8)
  header.write('RIFF')
  header.writeUInt32LE(payload.length, 4)
  return Buffer.concat([header, payload])
}
