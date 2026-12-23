import { describe, expect, it } from 'vitest'
import items from '../data/items.json' with { type: 'json' }
import npcs from '../data/npcs.json' with { type: 'json' }
import places from '../data/places.json' with { type: 'json' }
import { CodeSpriteProvider } from '../src/art/character/CodeSpriteProvider.ts'
import { CHARACTER_HEIGHT, CHARACTER_WIDTH } from '../src/art/sprites.ts'
import { toAppearance } from '../src/character/character.ts'
import { itemsSchema } from '../src/schema/items.ts'
import { npcsSchema, placesSchema } from '../src/schema/npcs.ts'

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
    for (const facing of ['front', 'back'] as const) {
      const layers = new CodeSpriteProvider().characterLayers(toAppearance({ [slot]: id }), facing)
      for (const draw of layers) draw(ctx as unknown as CanvasRenderingContext2D)
    }
  })
})

describe('npcs.json, places.json', () => {
  it('형식이 맞다', () => {
    expect(npcsSchema.safeParse(npcs).error?.issues).toBeUndefined()
    expect(placesSchema.safeParse(places).error?.issues).toBeUndefined()
  })
  it.each(npcs.map((npc) => [npc.id, npc]))('%s의 모습과 장소가 실제로 있다', (_id, npc) => {
    // 없는 아이템이면 toAppearance가 기본값으로 바꿔서 달라진다.
    expect(toAppearance(npc.appearance)).toEqual(npc.appearance)
    expect(places.map((place) => place.id)).toContain(npc.place)
  })
  it.each(places.map((place) => place.id))('%s에는 손님 수만큼 자리가 있고 마스터가 한 명 있다', (id) => {
    const here = npcs.filter((npc) => npc.place === id)
    const guests = here.filter((npc) => npc.role === 'guest')
    expect(new CodeSpriteProvider().place(id).seats.length).toBeGreaterThanOrEqual(guests.length)
    expect(here.length - guests.length).toBe(1)
  })
})
