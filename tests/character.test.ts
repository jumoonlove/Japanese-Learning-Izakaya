import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import {
  loadCharacter,
  parseCharacter,
  saveCharacter,
  serializeCharacter,
  toAppearance,
  toKatakanaName,
} from '../src/character/character.ts'
import { IndexedDbStore } from '../src/platform/storage.ts'

describe('이름', () => {
  it('히라가나와 반각을 가타카나로 바꾼다', () => {
    expect(toKatakanaName(' ゆうこ ')).toBe('ユウコ')
    expect(toKatakanaName('ﾕｳ')).toBe('ユウ')
    expect(toKatakanaName('じょー')).toBe('ジョー')
  })
  it.each(['', 'ー', '유우', 'yu', '優', 'ア'.repeat(9)])('가나로 읽을 수 없거나 너무 길면 거절한다: %s', (name) => {
    expect(toKatakanaName(name)).toBeNull()
  })
})

describe('저장', () => {
  const character = { name: 'ユウ', appearance: toAppearance({ hair: 'hair_long', glasses: 'glasses_round' }) }

  it('다시 열어도 그대로다', async () => {
    expect(await loadCharacter(new IndexedDbStore('c'))).toBeNull()
    await saveCharacter(new IndexedDbStore('c'), character)
    expect(await loadCharacter(new IndexedDbStore('c'))).toEqual(character)
  })
  it('아이템을 번호가 아닌 id로 적은 JSON이다', () => {
    expect(JSON.parse(serializeCharacter(character))).toMatchObject({ version: 1, name: 'ユウ', hair: 'hair_long' })
  })
  it('없어진 아이템은 기본으로 바꾸고 나머지는 지킨다', () => {
    const json = JSON.stringify({ version: 1, name: 'ユウ', hair: '없는것', glasses: 'glasses_round' })
    expect(parseCharacter(json)?.appearance).toMatchObject({ hair: 'hair_short', glasses: 'glasses_round' })
  })
  it('깨진 저장값은 버린다', () => {
    expect(parseCharacter('{')).toBeNull()
    expect(parseCharacter('null')).toBeNull()
  })
})
