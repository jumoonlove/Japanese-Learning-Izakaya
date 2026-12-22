import { useEffect, useRef } from 'react'
import { forEachPixel, pixelSize, type PixelMap } from './pixel.ts'

/** 원본 크기로 그린 뒤 CSS로 정수배 확대한다. */
export function PixelCanvas({ map, scale, label }: { map: PixelMap; scale: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { width, height } = pixelSize(map)

  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)
    forEachPixel(map, (x, y, color) => {
      ctx.fillStyle = color
      ctx.fillRect(x, y, 1, 1)
    })
  }, [map, width, height])

  return (
    <canvas
      ref={ref}
      className="pixel"
      width={width}
      height={height}
      style={{ width: width * scale, height: height * scale }}
      role="img"
      aria-label={label}
    />
  )
}
