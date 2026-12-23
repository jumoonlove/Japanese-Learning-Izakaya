import { describe, expect, it } from 'vitest'
import items from '../data/items.json' with { type: 'json' }
import { CodeSpriteProvider } from '../src/art/character/CodeSpriteProvider.ts'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../src/art/sprites.ts'
import { toAppearance } from '../src/character/character.ts'
import { itemsSchema } from '../src/schema/items.ts'

describe('items.json', () => {
  it('형식이 맞다', () => {
    expect(itemsSchema.safeParse(items).error?.issues).toBeUndefined()
  })

  it.each(items.map((item) => [item.id, item.slot]))('%s의 그림이 있고 칸을 벗어나지 않는다', (id, slot) => {
    const ctx = {
      fillStyle: '',
      fillRect: (x: number, y: number) => {
        expect(x >= 0 && x < CHARACTER_WIDTH && y >= 0 && y < CHARACTER_HEIGHT).toBe(true)
      },
    }
    const layers = new CodeSpriteProvider().characterLayers(toAppearance({ [slot]: id }))
    for (const draw of layers) draw(ctx as unknown as CanvasRenderingContext2D)
  })
})
