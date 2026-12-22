import type { PixelMap } from './pixel.ts'

/** 가게 앞 붉은 등불. 앱 아이콘과 머리글에 쓴다. */
export const lantern: PixelMap = {
  palette: {
    k: '#3a2420',
    b: '#7a4a2b',
    r: '#c8402f',
    d: '#97291f',
    o: '#e8693f',
    y: '#ffd27a',
    w: '#fff1c9',
  },
  rows: [
    '.......kk.......',
    '.......kk.......',
    '.....kbbbbk.....',
    '....kkkkkkkk....',
    '...kdrrooorrk...',
    '..kdrroyyoorrk..',
    '..kddddddddddk..',
    '.kdrroywwyoorrk.',
    '.kdrroywwyoorrk.',
    '.kddddddddddddk.',
    '.kdrroywwyoorrk.',
    '..kdrroyyoorrk..',
    '..kddddddddddk..',
    '...kdrrooorrk...',
    '....kkkkkkkk....',
    '.....kbbbbk.....',
  ],
}
