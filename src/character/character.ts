import type { Slot } from '../schema/items.ts'
import type { KeyValueStore } from '../platform/storage.ts'
import { findItem, itemsIn } from './items.ts'

export type Appearance = Record<Slot, string>

export interface Character {
  /** 손님이 부르는 이름. 가타카나로 저장한다. */
  name: string
  appearance: Appearance
}

const KEY = 'character'
const VERSION = 1
export const NAME_MAX = 8

export const SLOT_NAMES: Record<Slot, string> = {
  skin: '피부',
  eyes: '눈',
  hair: '머리',
  hair_color: '머리색',
  top_color: '상의',
  bottom_color: '하의',
  hat: '모자',
  glasses: '안경',
}
export const SLOT_ORDER = Object.keys(SLOT_NAMES) as Slot[]

/** 저장값에 없거나 사라진 아이템은 그 칸의 첫 번째 아이템으로 바꾼다. */
export function toAppearance(saved: Partial<Record<Slot, unknown>> = {}): Appearance {
  return Object.fromEntries(
    SLOT_ORDER.map((slot) => [slot, (findItem(slot, saved[slot]) ?? itemsIn(slot)[0])?.id]),
  ) as Appearance
}

/** 히라가나를 가타카나로 바꾼다. 가나로 읽을 수 없는 이름이면 null. */
export function toKatakanaName(input: string): string | null {
  const name = input
    .normalize('NFKC')
    .replace(/\s/g, '')
    .replace(/[ぁ-ゖ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
  return /^[ァ-ヺ][ァ-ヺー]*$/.test(name) && name.length <= NAME_MAX ? name : null
}

export function serializeCharacter(character: Character): string {
  return JSON.stringify({ version: VERSION, name: character.name, ...character.appearance })
}

export function parseCharacter(json: string): Character | null {
  try {
    const saved = JSON.parse(json) as { name?: unknown } & Partial<Record<Slot, unknown>>
    const name = typeof saved.name === 'string' ? toKatakanaName(saved.name) : null
    return name ? { name, appearance: toAppearance(saved) } : null
  } catch {
    return null
  }
}

export async function loadCharacter(store: KeyValueStore): Promise<Character | null> {
  const json = await store.get<string>(KEY)
  return json === undefined ? null : parseCharacter(json)
}

export function saveCharacter(store: KeyValueStore, character: Character): Promise<void> {
  return store.set(KEY, serializeCharacter(character))
}
