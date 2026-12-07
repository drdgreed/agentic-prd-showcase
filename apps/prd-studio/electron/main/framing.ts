// NDJSON framing for the sidecar's stdout: one JSON object per line.
// Chunks arrive split anywhere — mid-line, mid-character, several lines at once — so
// bytes are kept until a newline and only then decoded. A line longer than the limit
// is never held in memory: its first bytes are reported and the rest is dropped up to
// the next newline.
export const MAX_LINE = 1024 * 1024

export class LineDecoder {
  private parts: Buffer[] = []
  private size = 0
  private dropping = false

  constructor(
    private readonly onLine: (line: string) => void,
    private readonly onOversize: (head: string, bytes: number) => void,
    private readonly max = MAX_LINE
  ) {}

  push(chunk: Buffer): void {
    let start = 0
    while (start < chunk.length) {
      const nl = chunk.indexOf(10, start)
      const piece = chunk.subarray(start, nl === -1 ? chunk.length : nl)
      if (this.dropping) this.size += piece.length
      else if (this.size + piece.length > this.max) this.startDropping(piece)
      else {
        this.parts.push(piece)
        this.size += piece.length
      }
      if (nl === -1) return
      this.endLine()
      start = nl + 1
    }
  }

  private startDropping(piece: Buffer): void {
    const head = Buffer.concat([...this.parts, piece.subarray(0, 256)]).subarray(0, 256).toString('utf8')
    this.onOversize(head, this.size + piece.length)
    this.parts = []
    this.size += piece.length
    this.dropping = true
  }

  private endLine(): void {
    if (!this.dropping) {
      const line = Buffer.concat(this.parts).toString('utf8').replace(/\r$/, '')
      if (line.trim()) this.onLine(line)
    }
    this.parts = []
    this.size = 0
    this.dropping = false
  }
}

/** The request id at the start of a line the sidecar wrote (`{"id":7,…`), so an oversized reply can fail its call. */
export function leadingId(head: string): number | string | undefined {
  const m = /^\s*\{\s*"id"\s*:\s*(\d+|"(?:[^"\\]|\\.)*")/.exec(head)
  if (!m?.[1]) return undefined
  return m[1].startsWith('"') ? (JSON.parse(m[1]) as string) : Number(m[1])
}
