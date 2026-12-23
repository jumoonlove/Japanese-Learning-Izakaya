import { useEffect, useRef } from 'react'
import type { Appearance } from '../character/character.ts'
import { sprites } from './current.ts'
import type { PlaceArt, Spot } from './sprites.ts'

export interface View extends Spot {
  width: number
  height: number
}

/** 도트가 뭉개지지 않도록 화면 픽셀의 정수배로만 확대한다. */
export function fitScale(available: number, width: number): number {
  return Math.max(1, Math.floor((available * devicePixelRatio) / width)) / devicePixelRatio
}

interface Props {
  art: PlaceArt
  /** 앉아 있는 사람들 */
  seated: readonly { appearance: Appearance; seat: Spot }[]
  master?: Appearance
  /** 가게의 일부만 크게 보여줄 때의 범위 */
  view?: View
  scale: number
  label: string
}

export function PlaceCanvas({ art, seated, master, view, scale, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { x, y, width, height } = view ?? { x: 0, y: 0, width: art.width, height: art.height }

  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const person = (appearance: Appearance, spot: Spot, facing: 'front' | 'back') => {
      ctx.save()
      ctx.translate(spot.x, spot.y)
      for (const draw of sprites.characterLayers(appearance, facing)) draw(ctx)
      ctx.restore()
    }
    ctx.setTransform(1, 0, 0, 1, -x, -y)
    art.back(ctx)
    for (const { appearance, seat } of seated) person(appearance, seat, 'front')
    art.front(ctx)
    for (const { seat } of seated) art.order(ctx, seat)
    if (master) person(master, art.master, 'back')
  }, [art, seated, master, x, y, width, height])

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
