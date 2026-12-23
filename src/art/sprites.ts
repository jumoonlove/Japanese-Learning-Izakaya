import type { Appearance } from '../character/character.ts'

export const CHARACTER_WIDTH = 24
export const CHARACTER_HEIGHT = 32

/** 캐릭터 한 겹을 (0, 0)부터 24x32 크기로 그린다. 색을 고르는 칸은 색까지 입혀서 그린다. */
export type DrawLayer = (ctx: CanvasRenderingContext2D) => void

export interface Spot {
  x: number
  y: number
}

/** 장소 그림. 뒤 배경 → 손님 → 카운터 → 음식 → 마스터(뒷모습) 순서로 그린다. */
export interface PlaceArt {
  width: number
  height: number
  back: DrawLayer
  front: DrawLayer
  /** 손님 자리와, 그 손님 옆에서 내가 앉을 자리 */
  seats: { guest: Spot; player: Spot }[]
  /** 카운터 안쪽, 손님을 마주 보는 자리 */
  master: Spot
  /** 자리 앞 카운터에 놓인 음식 */
  order(ctx: CanvasRenderingContext2D, seat: Spot): void
}

/**
 * 그림을 내주는 쪽. 지금은 코드로 그리지만, PNG를 쓰는 구현으로 바꿔도 화면 코드는 그대로다.
 * 아래에서 위로 쌓을 순서대로 돌려준다. 앞모습: 피부, 눈, 머리카락, 하의, 상의, 안경, 모자
 */
export interface SpriteProvider {
  characterLayers(appearance: Appearance, facing?: 'front' | 'back'): DrawLayer[]
  place(id: string): PlaceArt
}
