import { describe, expect, it } from 'vitest'
import anime from '../data/catalogs/anime.json' with { type: 'json' }
import expressions from '../data/expressions.json' with { type: 'json' }
import npcs from '../data/npcs.json' with { type: 'json' }
import places from '../data/places.json' with { type: 'json' }
import { scenes } from '../src/dialogue/content.ts'
import { normalizeJapanese } from '../src/lib/text.ts'
import { findExpressionProblems, findSceneProblems } from '../src/dialogue/validate.ts'
import { catalogSchema, expressionsSchema, sceneSchema, type Scene } from '../src/schema/dialogue.ts'

const known = { npcs: npcs.map((n) => n.id), places: places.map((p) => p.id), expressions }

describe('대화 데이터', () => {
  it('장면이 있고 id가 겹치지 않는다', () => {
    expect(scenes.length).toBeGreaterThan(0)
    expect(new Set(scenes.map((s) => s.id)).size).toBe(scenes.length)
  })
  it.each(scenes.map((scene) => [scene.id, scene] as const))('%s', (_id, scene) => {
    expect(sceneSchema.safeParse(scene).error?.issues).toBeUndefined()
    expect(findSceneProblems(scene, known)).toEqual([])
  })
  it('표현', () => {
    expect(expressionsSchema.safeParse(expressions).error?.issues).toBeUndefined()
    expect(findExpressionProblems(expressions)).toEqual([])
  })
  it('작품 별칭이 겹치지 않는다', () => {
    expect(catalogSchema.safeParse(anime).error?.issues).toBeUndefined()
    const names = anime.flatMap((entry) => [
      ...new Set([entry.ja, ...entry.aliases].map((name) => normalizeJapanese(name))),
    ])
    expect(names.filter((name, i) => names.indexOf(name) !== i)).toEqual([])
  })
})

describe('빠지거나 어긋난 데이터를 잡아낸다', () => {
  const broken = (change: (scene: Scene) => void) => {
    const scene = structuredClone(scenes[0]!) as Scene
    change(scene)
    return scene
  }
  const npcNode = (scene: Scene) => scene.nodes.find((n) => n.type === 'npc')!
  const playerNode = (scene: Scene) => scene.nodes.find((n) => n.type === 'player')!

  it.each([
    ['손님 대사의 반말', (s: Scene) => Reflect.deleteProperty(npcNode(s), 'casual')],
    ['손님 대사의 정중체', (s: Scene) => Reflect.deleteProperty(npcNode(s), 'polite')],
    ['플레이어의 반말', (s: Scene) => Reflect.deleteProperty(playerNode(s), 'casual')],
    ['반말 정답 목록', (s: Scene) => Reflect.deleteProperty(playerNode(s).casual, 'accept')],
    ['정중체 선택지', (s: Scene) => Reflect.deleteProperty(playerNode(s).polite, 'choices')],
    ['힌트', (s: Scene) => Reflect.deleteProperty(playerNode(s).polite, 'hints_ko')],
    ['오답 설명', (s: Scene) => playerNode(s).polite.choices.forEach((c) => delete c.why_ko)],
  ])('%s 누락', (_name, change) => {
    expect(sceneSchema.safeParse(broken(change)).success).toBe(false)
  })
  it.each([
    ['읽기가 없는 한자', (s: Scene) => void (npcNode(s).polite.ja = '今日は'), '읽기가 없는 한자'],
    ['선택지 결과가 판정과 다름', (s: Scene) => void (playerNode(s).polite.accept = ['{乾杯|かんぱい}。']), '판정은'],
    ['없는 노드', (s: Scene) => void (npcNode(s).next = 'nowhere'), '없는 노드'],
    ['없는 표현', (s: Scene) => void s.new_expressions.push('nothing'), '없는 표현'],
  ])('%s', (_name, change, message) => {
    expect(findSceneProblems(broken(change), known).join('\n')).toContain(message)
  })
})
