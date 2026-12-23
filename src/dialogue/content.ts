import type { Expression, Scene } from '../schema/dialogue.ts'
import expressionData from '../../data/expressions.json' with { type: 'json' }

// data/scenes에 파일을 넣기만 하면 장면이 추가된다. 형식과 내용은 tests/scenes.test.ts가 배포 전에 검사한다.
const files = import.meta.glob<Scene>('../../data/scenes/*.json', { eager: true, import: 'default' })

export const scenes: readonly Scene[] = Object.values(files).sort(
  (a, b) => a.required_level - b.required_level || a.id.localeCompare(b.id),
)

const expressions = new Map((expressionData as readonly Expression[]).map((e) => [e.id, e]))

export function findExpression(id: string): Expression | undefined {
  return expressions.get(id)
}
