import { useEffect, useRef } from 'react'
import type { Appearance } from '../character/character.ts'
import { CodeSpriteProvider } from './character/CodeSpriteProvider.ts'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH, type SpriteProvider } from './sprites.ts'

// PNG로 바꿀 때는 이 한 줄만 다른 구현으로 바꾼다.
const sprites: SpriteProvider = new CodeSpriteProvider()

interface Props {
  appearance: Appearance
  scale: number
  /** 옆에 이름이 따로 적혀 있으면 비워 둔다. */
  label?: string
}

export function CharacterCanvas({ appearance, scale, label }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, CHARACTER_WIDTH, CHARACTER_HEIGHT)
    for (const draw of sprites.characterLayers(appearance)) draw(ctx)
  }, [appearance])

  return (
    <canvas
      ref={ref}
      className="pixel"
      width={CHARACTER_WIDTH}
      height={CHARACTER_HEIGHT}
      style={{ width: CHARACTER_WIDTH * scale, height: CHARACTER_HEIGHT * scale }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  )
}
