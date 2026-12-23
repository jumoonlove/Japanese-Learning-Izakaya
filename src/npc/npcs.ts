import type { Npc } from '../schema/npcs.ts'
import data from '../../data/npcs.json' with { type: 'json' }

// 형식은 tests/data.test.ts가 배포 전에 검사한다.
const npcs = data as unknown as readonly Npc[]

export function guestsAt(place: string): Npc[] {
  return npcs.filter((npc) => npc.role === 'guest' && npc.place === place)
}

export function findNpc(id: string): Npc | undefined {
  return npcs.find((npc) => npc.id === id)
}

export function masterOf(place: string): Npc | undefined {
  return npcs.find((npc) => npc.role === 'master' && npc.place === place)
}
