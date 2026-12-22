import { describe, expect, it } from 'vitest'
import { matchesAny, normalizeJapanese } from '../src/lib/text.ts'

describe('normalizeJapanese', () => {
  it('가타카나, 반각 가나, 공백, 문장부호 차이를 없앤다', () => {
    expect(normalizeJapanese('「ナルト」 が 好きです。')).toBe('なるとが好きです')
    expect(normalizeJapanese('ﾅﾙﾄ')).toBe('なると')
    expect(normalizeJapanese('ＮＡＲＵＴＯ')).toBe('naruto')
  })
  it('장음 기호는 문장부호가 아니므로 남긴다', () => {
    expect(normalizeJapanese('ラーメン')).toBe('らーめん')
  })
})

describe('matchesAny', () => {
  it('표기만 다른 답은 같고, 조사가 다르면 다르다', () => {
    expect(matchesAny('すきなあにめはなんですか？', ['すきなアニメはなんですか'])).toBe(true)
    expect(matchesAny('ナルトを好きです', ['ナルトが好きです'])).toBe(false)
  })
})
