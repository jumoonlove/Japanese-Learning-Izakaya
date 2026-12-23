import type { Item, Slot } from '../schema/items.ts'
import data from '../../data/items.json' with { type: 'json' }

// 형식은 tests/data.test.ts가 배포 전에 검사하므로, 실행 중에는 다시 검사하지 않는다.
export const items = data as unknown as readonly Item[]

const byId = new Map(items.map((item) => [item.id, item]))

export function itemsIn(slot: Slot): Item[] {
  return items.filter((item) => item.slot === slot)
}

export function findItem(slot: Slot, id: unknown): Item | undefined {
  const item = byId.get(String(id))
  return item?.slot === slot ? item : undefined
}
