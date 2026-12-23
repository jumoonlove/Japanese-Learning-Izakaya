/**
 * 정면 캐릭터 도트. 좌우 대칭이라 왼쪽 12칸만 적고 뒤집어 쓴다.
 * s/d 피부, h/j 머리, t/u 상의, b/c 하의 (앞이 기본색, 뒤가 그늘색). 나머지는 고정색이다.
 */
export const FIXED_COLORS: Record<string, string> = {
  k: '#3a2420',
  p: '#f09a86',
  m: '#a8483c',
  w: '#ffffff',
  o: '#5b3a2a',
  a: '#c8402f',
  e: '#97291f',
  g: '#8a5a1f',
  f: '#fff6e0',
}

export interface HalfSprite {
  /** 첫 줄의 세로 위치 */
  top: number
  rows: string[]
}

export const SKIN: HalfSprite = {
  top: 4,
  rows: [
    '.......kkkkk',
    '.....kksssss',
    '....ksssssss',
    '...kssssssss',
    '...kssssssss',
    '...kssssssss',
    '..kkssssssss',
    '..ksssssssss',
    '..ksssssssss',
    '..kkssssssss',
    '...ksppsssss',
    '...ksssssssm',
    '....kdssssss',
    '.....kkddddd',
    '.......kkddd',
    '........dddd',
    '............',
    '............',
    '............',
    '............',
    '.....ss.....',
    '....kssk....',
    '.....kk.....',
  ],
}

export const EYES: Record<string, HalfSprite> = {
  eyes_round: { top: 11, rows: ['.......kw...', '.......kk...', '.......kk...'] },
  eyes_smile: { top: 11, rows: ['.......kk...', '......k..k..'] },
  eyes_sleepy: { top: 12, rows: ['......kkkk..', '.......kk...'] },
}

const HAIR_TOP = [
  '.......kkkkk',
  '.....kkhhhhh',
  '....khhhhhhh',
  '...khhhhhhhh',
  '..khhhhhhhhh',
  '..khhhhhhhhh',
  '..khhhhhhhhh',
  '..khhhhhhhhh',
]

export const HAIR: Record<string, HalfSprite> = {
  hair_short: { top: 1, rows: [...HAIR_TOP, '..khhhjhhhjh', '..khhj.jhj.j', '..khj.......', '...k........'] },
  hair_bob: {
    top: 1,
    rows: [
      ...HAIR_TOP,
      '..khhhhhhhhh',
      '..khhhjjjjjj',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..kjjk......',
      '...kk.......',
    ],
  },
  hair_long: {
    top: 1,
    rows: [
      ...HAIR_TOP,
      '..khhhhhhhjj',
      '..khhhhhjj..',
      '..khhhj.....',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..khhj......',
      '..khhhj.....',
      '..khhhhj....',
      '..khhhhj....',
      '..khhhh.....',
      '..khhhh.....',
      '..khhj......',
      '..kjjj......',
      '...kkk......',
    ],
  },
  hair_curly: {
    top: 0,
    rows: [
      '.....kkk.kkk',
      '...kkhhhkhhh',
      '..khhhhhhhhh',
      '..khhjhhhjhh',
      '.khhhhhhhhhh',
      '.khhhhjhhhhj',
      '.kjhhhhhhhhh',
      '.khhhhhhjhhh',
      '.khhhjhhhhhh',
      '.khhhhhjhhhj',
      '.kjhhhj.jjj.',
      '.khhhj......',
      '.khjh.......',
      '.kjhh.......',
      '..khj.......',
      '...k........',
    ],
  },
}

export const BOTTOM: HalfSprite = {
  top: 25,
  rows: ['......kbbbbb', '......kbbbbb', '......kbbbbc', '......kbbbck', '......kccckk', '.....koooook', '.....kkkkkkk'],
}

export const TOP: HalfSprite = {
  top: 18,
  rows: [
    '......kkttt.',
    '.....ktttttt',
    '....kttttttt',
    '....kttktttt',
    '....kttktttt',
    '....kuuktttt',
    '....k..kuuuu',
  ],
}

export const GLASSES: Record<string, HalfSprite> = {
  glasses_none: { top: 0, rows: [] },
  glasses_round: { top: 10, rows: ['......gggg..', '.....g....g.', '...ggg....gg', '.....g....g.', '......gggg..'] },
  glasses_square: { top: 10, rows: ['.....gggggg.', '.....g....g.', '...ggg....gg', '.....g....g.', '.....gggggg.'] },
}

export const HAT: Record<string, HalfSprite> = {
  hat_none: { top: 0, rows: [] },
  hat_beanie: {
    top: 0,
    rows: [
      '.......kkkkk',
      '....kkkaaaaa',
      '...kaaaaaaaa',
      '..kaaaaaaaaa',
      '.kaaaaaaaaaa',
      '.keaeaeaeaea',
      '.keaeaeaeaea',
      '.kkkkkkkkkkk',
    ],
  },
  hat_headband: { top: 5, rows: ['.kkkkkkkkkkk', '.kffffafffff', '.kffffffafff', '.kkkkkkkkkkk'] },
}

/** 뒷모습에서 얼굴 자리를 덮는 뒷머리. 어떤 머리 모양 위에도 겹쳐 쓴다. */
export const HEAD_BACK: HalfSprite = {
  top: 9,
  rows: [
    '...hhhhhhhhh',
    '...hhhhhhhhh',
    '..khhhhhhhhh',
    '..khhhhhhhhh',
    '..kjhhhhhhhh',
    '...khhhhhhhh',
    '...kjhhhhhhh',
    '....kjhhhhhh',
    '.....kjjjjjj',
    '......kkdddd',
  ],
}

/** 뒷모습에서는 옷깃이 목 뒤를 덮는다. */
export const COLLAR_BACK: HalfSprite = { top: 18, rows: ['..........tt', '..........uu'] }

export const HAT_BACK: Record<string, HalfSprite> = {
  hat_none: HAT.hat_none!,
  hat_beanie: HAT.hat_beanie!,
  // 뒤에서 묶은 매듭
  hat_headband: { top: 5, rows: ['.kkkkkkkkkkk', '.kffffffffkf', '.kfffffffkkf', '.kkkkkkkkfkk', '........kffk', '........kkk.'] },
}
