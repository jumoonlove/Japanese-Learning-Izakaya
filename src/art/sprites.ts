import type { Appearance } from '../character/character.ts'

export const CHARACTER_WIDTH = 24
export const CHARACTER_HEIGHT = 32

/** 캐릭터 한 겹을 (0, 0)부터 24x32 크기로 그린다. 색을 고르는 칸은 색까지 입혀서 그린다. */
export type DrawLayer = (ctx: CanvasRenderingContext2D) => void

/**
 * 그림을 내주는 쪽. 지금은 코드로 그리지만, PNG를 쓰는 구현으로 바꿔도 화면 코드는 그대로다.
 * 아래에서 위로 쌓을 순서대로 돌려준다: 피부, 눈, 머리카락, 하의, 상의, 안경, 모자
 */
export interface SpriteProvider {
  characterLayers(appearance: Appearance): DrawLayer[]
}
