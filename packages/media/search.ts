import { requireValue } from '../core'
export async function searchImage(query: string) {
  requireValue(query, 'Escribe una búsqueda.')
  const url = new URL('https://commons.wikimedia.org/w/api.php')
  url.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    generator: 'search',
    gsrsearch: query,
    gsrnamespace: '6',
    gsrlimit: '8',
    prop: 'imageinfo',
    iiprop: 'extmetadata|url'
  }).toString()
  const fallback =
    'Consulta licencias y atribución en Commons: https://commons.wikimedia.org/wiki/Special:MediaSearch?type=image&search=' +
    encodeURIComponent(query)
  try {
    const r = await fetch(url, {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'NexusBotMD/1.0 (interactive image search)' }
    })
    if (!r.ok) return fallback
    const data = await r.json(),
      results: string[] = []
    for (const page of Object.values(data.query?.pages || {}) as {
      title: string
      imageinfo?: {
        extmetadata?: { LicenseShortName?: { value: string } }
        descriptionurl: string
      }[]
    }[]) {
      const info = page.imageinfo?.[0],
        license = info?.extmetadata?.LicenseShortName?.value || ''
      if (info && /^(CC0|Public domain|CC BY(?:-SA)? [\d.]+)$/i.test(license))
        results.push(page.title + ' · ' + license + '\n' + info.descriptionurl)
    }
    return results.slice(0, 3).join('\n\n') || fallback
  } catch {
    return fallback
  }
}
