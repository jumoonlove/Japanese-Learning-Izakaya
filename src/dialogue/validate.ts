import { readingGroups } from '../learning/reading.ts'
import type { Expression, Scene } from '../schema/dialogue.ts'
import { judge, type Register } from './judge.ts'
import { parseMarkup, toPlainText, type Vars } from './markup.ts'

const REGISTERS: readonly Register[] = ['polite', 'casual']
const KANJI = /[\u3400-\u9fff々]/
const SAMPLE: Vars = { player: 'ユウ' }

/** 일본어 문장의 표기 문제를 찾는다. 한국어 설명 속의 일본어에도 쓴다. */
function checkMarkup(where: string, markup: string): string[] {
  try {
    const segments = parseMarkup(markup, SAMPLE)
    const problems = segments
      .filter((s) => s.type !== 'slot' && s.type !== 'ruby' && KANJI.test(s.text))
      .map((s) => `${where}: 읽기가 없는 한자 “${s.type === 'slot' ? s.name : s.text}”`)
    const unread = segments.every((s) => s.type !== 'slot')
      ? readingGroups(segments).filter((g) => /[ぁ-ゖァ-ヺ]/.test(g.text) && !/^[っッんン]+$/.test(g.text) && !g.hangul)
      : []
    return [...problems, ...unread.map((g) => `${where}: 독음을 만들 수 없는 “${g.text}”`)]
  } catch (error) {
    return [`${where}: ${error instanceof Error ? error.message : String(error)}`]
  }
}

/** 형식 검사(schema)로는 잡을 수 없는, 내용이 서로 맞지 않는 문제를 찾는다. */
export function findSceneProblems(
  scene: Scene,
  known: { npcs: readonly string[]; places: readonly string[]; expressions: readonly Expression[] },
): string[] {
  const problems: string[] = []
  const nodes = new Map(scene.nodes.map((node) => [node.id, node]))
  if (nodes.size !== scene.nodes.length) problems.push(`${scene.id}: 노드 id가 겹침`)
  if (!known.npcs.includes(scene.npc)) problems.push(`${scene.id}: 없는 손님 ${scene.npc}`)
  if (!known.places.includes(scene.place)) problems.push(`${scene.id}: 없는 장소 ${scene.place}`)
  for (const id of scene.new_expressions) {
    if (!known.expressions.some((e) => e.id === id)) problems.push(`${scene.id}: 없는 표현 ${id}`)
  }

  const reached = new Set<string>()
  for (let id = scene.start; id !== 'end'; ) {
    const node = nodes.get(id)
    if (!node) {
      problems.push(`${scene.id}: 없는 노드 ${id}`)
      break
    }
    if (reached.has(id)) {
      problems.push(`${scene.id}: ${id}에서 대화가 끝나지 않고 되돌아감`)
      break
    }
    reached.add(id)
    id = node.next
  }
  for (const id of nodes.keys()) if (!reached.has(id)) problems.push(`${scene.id}/${id}: 아무 데서도 이어지지 않음`)

  for (const node of scene.nodes) {
    const at = `${scene.id}/${node.id}`
    if (node.type === 'npc') {
      if (node.speaker && !known.npcs.includes(node.speaker)) problems.push(`${at}: 없는 인물 ${node.speaker}`)
      for (const register of REGISTERS) problems.push(...checkMarkup(`${at}/${register}`, node[register].ja))
      continue
    }
    const accepted = { polite: node.polite.accept, casual: node.casual.accept }
    for (const register of REGISTERS) {
      const where = `${at}/${register}`
      const { accept, choices, hints_ko } = node[register]
      const broken = [
        ...accept.flatMap((ja) => checkMarkup(`${where}/accept`, ja)),
        ...choices.flatMap((c) => [
          ...checkMarkup(`${where}/choices`, c.ja),
          ...(c.why_ko ? checkMarkup(`${where}/why_ko`, c.why_ko) : []),
        ]),
        ...hints_ko.flatMap((hint) => checkMarkup(`${where}/hints_ko`, hint)),
      ]
      problems.push(...broken)
      if (broken.length) continue
      for (const choice of choices) {
        const said = toPlainText(choice.ja, SAMPLE)
        const { result } = judge(said, { accepted, register, vars: SAMPLE })
        if (result !== choice.result) problems.push(`${where}: “${said}”는 ${choice.result}라고 적혔지만 판정은 ${result}`)
      }
    }
  }
  return problems
}

export function findExpressionProblems(expressions: readonly Expression[]): string[] {
  const ids = expressions.map((e) => e.id)
  return [
    ...ids.filter((id, i) => ids.indexOf(id) !== i).map((id) => `표현 id가 겹침: ${id}`),
    ...expressions.flatMap((e) => REGISTERS.flatMap((r) => checkMarkup(`표현 ${e.id}/${r}`, e[r].ja))),
  ]
}
