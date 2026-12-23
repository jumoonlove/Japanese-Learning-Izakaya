import type { Appearance } from '../../character/character.ts'
import { findItem } from '../../character/items.ts'
import type { Slot } from '../../schema/items.ts'
import { forEachPixel, type PixelMap } from '../pixel.ts'
import { izakaya } from '../place/izakaya.ts'
import type { DrawLayer, PlaceArt, SpriteProvider } from '../sprites.ts'
import {
  BOTTOM,
  COLLAR_BACK,
  EYES,
  FIXED_COLORS,
  GLASSES,
  HAIR,
  HAT,
  HAT_BACK,
  HEAD_BACK,
  SKIN,
  TOP,
  type HalfSprite,
} from './pixels.ts'

const mirror = (row: string) => row + [...row].reverse().join('')

function shape(table: Record<string, HalfSprite>, id: string): HalfSprite {
  const sprite = table[id]
  if (!sprite) throw new Error(`그림이 없는 아이템: ${id}`)
  return sprite
}

export class CodeSpriteProvider implements SpriteProvider {
  characterLayers(appearance: Appearance, facing: 'front' | 'back' = 'front'): DrawLayer[] {
    const palette = {
      ...FIXED_COLORS,
      ...this.#shades(appearance, 'skin', 's', 'd'),
      ...this.#shades(appearance, 'hair_color', 'h', 'j'),
      ...this.#shades(appearance, 'top_color', 't', 'u'),
      ...this.#shades(appearance, 'bottom_color', 'b', 'c'),
    }
    const hair = shape(HAIR, appearance.hair)
    const layers =
      facing === 'back'
        ? [SKIN, BOTTOM, TOP, COLLAR_BACK, hair, HEAD_BACK, shape(HAT_BACK, appearance.hat)]
        : [
            SKIN,
            shape(EYES, appearance.eyes),
            hair,
            BOTTOM,
            TOP,
            shape(GLASSES, appearance.glasses),
            shape(HAT, appearance.hat),
          ]
    return layers.map(({ top, rows }) => {
      const map: PixelMap = { palette, rows: rows.map(mirror) }
      return (ctx) =>
        forEachPixel(map, (x, y, color) => {
          ctx.fillStyle = color
          ctx.fillRect(x, y + top, 1, 1)
        })
    })
  }

  place(id: string): PlaceArt {
    if (id !== 'izakaya') throw new Error(`그림이 없는 장소: ${id}`)
    return izakaya
  }

  #shades(appearance: Appearance, slot: Slot, base: string, shade: string): Record<string, string> {
    const colors = findItem(slot, appearance[slot])?.colors
    if (!colors) throw new Error(`색이 없는 아이템: ${appearance[slot]}`)
    return { [base]: colors[0], [shade]: colors[1] }
  }
}
