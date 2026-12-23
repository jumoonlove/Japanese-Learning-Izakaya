import { CodeSpriteProvider } from './character/CodeSpriteProvider.ts'
import type { SpriteProvider } from './sprites.ts'

// PNG로 바꿀 때는 이 한 줄만 다른 구현으로 바꾼다.
export const sprites: SpriteProvider = new CodeSpriteProvider()
