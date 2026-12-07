// A zip of one folder, for saving a folder of files (the machine spec) as the one format it is
// offered in. No npm zip library (EX-03): deflate and CRC-32 from node:zlib. Regular files only —
// a symbolic link is never followed — so nothing outside the folder is ever read.
import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'

/** [path inside the folder, full path] of every regular file under `dir`, in name order. */
export async function folderFiles(dir: string, prefix = ''): Promise<[string, string][]> {
  const out: [string, string][] = []
  const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const e of entries) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name
    if (e.isDirectory()) out.push(...(await folderFiles(join(dir, e.name), rel)))
    else if (e.isFile()) out.push([rel, join(dir, e.name)])
  }
  return out
}

const TOO_BIG = { code: 'too_big_to_zip', message: 'This folder is too large to save as one zip from here. Save the whole set instead.' }

export function zip(entries: { name: string; data: Buffer }[], when = new Date()): Buffer {
  if (entries.length > 0xffff) throw TOO_BIG
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1)
  const date = ((Math.max(when.getFullYear(), 1980) - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate()
  const parts: Buffer[] = []
  const central: Buffer[] = []
  let offset = 0
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8')
    const body = deflateRawSync(e.data)
    const crc = crc32(e.data)
    if (offset + 30 + name.length + body.length > 0xffffffff || e.data.length > 0xffffffff) throw TOO_BIG
    // Shared by the local header (from its offset 4) and the central record (from its offset 6).
    const common = Buffer.alloc(26)
    common.writeUInt16LE(20, 0)           // version needed
    common.writeUInt16LE(0x0800, 2)       // UTF-8 names
    common.writeUInt16LE(8, 4)            // deflate
    common.writeUInt16LE(time & 0xffff, 6)
    common.writeUInt16LE(date & 0xffff, 8)
    common.writeUInt32LE(crc, 10)
    common.writeUInt32LE(body.length, 14)
    common.writeUInt32LE(e.data.length, 18)
    common.writeUInt16LE(name.length, 22) // extra field length stays 0
    const local = Buffer.alloc(4)
    local.writeUInt32LE(0x04034b50, 0)
    parts.push(local, common, name, body)
    const head = Buffer.alloc(6)
    head.writeUInt32LE(0x02014b50, 0)
    head.writeUInt16LE(20, 4)             // made by
    const tail = Buffer.alloc(14)         // comment length, disk, attributes: 0; then the local header's offset
    tail.writeUInt32LE(offset, 10)
    central.push(head, common, tail, name)
    offset += 30 + name.length + body.length
  }
  const dir = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(dir.length, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...parts, dir, end])
}

/** The folder as a zip whose entries sit under the folder's own name. */
export async function zipFolder(dir: string, top: string): Promise<Buffer> {
  const files = await folderFiles(dir)
  return zip(await Promise.all(files.map(async ([rel, full]) => ({ name: `${top}/${rel}`, data: await readFile(full) }))))
}
