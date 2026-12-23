import type { Register } from '../dialogue/judge.ts'
import type { KeyValueStore } from '../platform/storage.ts'
import type { Scene } from '../schema/dialogue.ts'

const KEY = 'progress'
const VERSION = 1

interface NpcProgress {
  xp: number
  /** 끝까지 본 장면 */
  cleared: string[]
}

export interface Progress {
  npcs: Record<string, NpcProgress>
  /** 배운 표현과 처음 배운 날. 7단계의 간격 반복이 이어서 쓴다. */
  expressions: Record<string, { learned: string }>
}

/** 레벨마다 필요한 친밀도. 장면을 처음 끝내면 100, 다시 하면 20 오른다. */
const LEVEL_XP = [0, 100, 200, 350, 500]
export const MAX_LEVEL = LEVEL_XP.length
const FIRST_CLEAR_XP = 100
const REPLAY_XP = 20
const CASUAL_LEVEL = 3

export const emptyProgress: Progress = { npcs: {}, expressions: {} }

export function xpOf(progress: Progress, npc: string): number {
  return progress.npcs[npc]?.xp ?? 0
}

export function levelOf(xp: number): number {
  return LEVEL_XP.filter((needed) => xp >= needed).length
}

/** 지금 레벨에서 다음 레벨까지 얼마나 왔는지 (0~1) */
export function levelRatio(xp: number): number {
  const level = levelOf(xp)
  const from = LEVEL_XP[level - 1] ?? 0
  const to = LEVEL_XP[level]
  return to === undefined ? 1 : (xp - from) / (to - from)
}

export function registerFor(xp: number): Register {
  return levelOf(xp) >= CASUAL_LEVEL ? 'casual' : 'polite'
}

export function finishScene(progress: Progress, scene: Scene, today: string): Progress {
  const before = progress.npcs[scene.npc] ?? { xp: 0, cleared: [] }
  const first = !before.cleared.includes(scene.id)
  const expressions = { ...progress.expressions }
  for (const id of scene.new_expressions) expressions[id] ??= { learned: today }
  return {
    npcs: {
      ...progress.npcs,
      [scene.npc]: {
        xp: before.xp + (first ? FIRST_CLEAR_XP : REPLAY_XP),
        cleared: first ? [...before.cleared, scene.id] : before.cleared,
      },
    },
    expressions,
  }
}

/** 기기 시간대 기준 날짜 (YYYY-MM-DD) */
export function localDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export async function loadProgress(store: KeyValueStore): Promise<Progress> {
  const json = await store.get<string>(KEY)
  if (json === undefined) return emptyProgress
  const saved = JSON.parse(json) as Partial<Progress>
  return { npcs: saved.npcs ?? {}, expressions: saved.expressions ?? {} }
}

export function saveProgress(store: KeyValueStore, progress: Progress): Promise<void> {
  return store.set(KEY, JSON.stringify({ version: VERSION, ...progress }))
}
