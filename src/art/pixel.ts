/** 글자 하나가 픽셀 하나인 그림. '.'은 투명. */
export interface PixelMap {
  palette: Record<string, string>
  rows: string[]
}

export function pixelSize(map: PixelMap): { width: number; height: number } {
  return { width: map.rows[0]?.length ?? 0, height: map.rows.length }
}

/** 투명하지 않은 픽셀마다 한 번씩 호출한다. 화면(Canvas)과 아이콘 생성 스크립트가 함께 쓴다. */
export function forEachPixel(map: PixelMap, visit: (x: number, y: number, color: string) => void): void {
  map.rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row.charAt(x)
      if (key === '.') continue
      const color = map.palette[key]
      if (!color) throw new Error(`팔레트에 없는 픽셀 '${key}' (${x}, ${y})`)
      visit(x, y, color)
    }
  })
}
