/**
 * Pyodide expects Python's standard library as one zip archive. A self-hosted copy made by
 * tools/static_site.py keeps the modules as readable text instead, so the archive is put together here.
 */
const table = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0 })
const crc = (data: Uint8Array) => { let c = 0xffffffff; for (const b of data) c = table[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

/** An uncompressed zip archive with the given text files. */
export function zip(files: [path: string, text: string][]): Blob {
  const text = new TextEncoder(), parts: Uint8Array<ArrayBuffer>[] = [], index: Uint8Array<ArrayBuffer>[] = []
  const head = (fields: [bytes: 2 | 4, value: number][], name: Uint8Array) => {
    const out = new Uint8Array(fields.reduce((s, [n]) => s + n, 0) + name.length), view = new DataView(out.buffer)
    let at = 0
    for (const [n, v] of fields) { if (n === 2) view.setUint16(at, v, true); else view.setUint32(at, v, true); at += n }
    out.set(name, at)
    return out
  }
  let offset = 0
  for (const [path, body] of files) {
    const name = text.encode(path), data = text.encode(body), sum = crc(data)
    const common: [2 | 4, number][] = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5821], [4, sum], [4, data.length], [4, data.length], [2, name.length], [2, 0]]
    index.push(head([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]], name))
    const local = head([[4, 0x04034b50], ...common], name)
    parts.push(local, data)
    offset += local.length + data.length
  }
  const size = index.reduce((s, x) => s + x.length, 0)
  const end = head([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, offset], [2, 0]], new Uint8Array())
  return new Blob([...parts, ...index, end], { type: 'application/zip' })
}
