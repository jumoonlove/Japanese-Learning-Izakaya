// 코드로 그린 등불을 앱 아이콘 PNG로 저장한다. 실행: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { lantern } from '../src/art/lantern.ts'
import { forEachPixel, pixelSize } from '../src/art/pixel.ts'

const BACKGROUND = '#f0b45a'
const outDir = new URL('../public/icons/', import.meta.url)

function rgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

function icon(size: number, fill: number): Buffer {
  const stride = size * 3 + 1
  const raw = Buffer.alloc(stride * size)
  const put = (x: number, y: number, [r, g, b]: [number, number, number]) => {
    const at = y * stride + 1 + x * 3
    raw[at] = r
    raw[at + 1] = g
    raw[at + 2] = b
  }
  const bg = rgb(BACKGROUND)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) put(x, y, bg)

  const { width, height } = pixelSize(lantern)
  const scale = Math.floor((size * fill) / Math.max(width, height))
  const left = Math.floor((size - width * scale) / 2)
  const top = Math.floor((size - height * scale) / 2)
  forEachPixel(lantern, (px, py, color) => {
    const c = rgb(color)
    for (let y = 0; y < scale; y++)
      for (let x = 0; x < scale; x++) put(left + px * scale + x, top + py * scale + y, c)
  })

  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // 채널당 비트 수
  header[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync(outDir, { recursive: true })
const targets: [string, number, number][] = [
  ['apple-touch-icon.png', 180, 0.8],
  ['icon-192.png', 192, 0.8],
  ['icon-512.png', 512, 0.8],
  ['icon-maskable-512.png', 512, 0.6],
]
for (const [name, size, fill] of targets) writeFileSync(new URL(name, outDir), icon(size, fill))
