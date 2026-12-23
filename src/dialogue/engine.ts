import type { PlayerNode, Scene, SceneNode } from '../schema/dialogue.ts'
import type { Register } from './judge.ts'

export interface Choice {
  id: number
  ja: string
}

export type Step =
  | { type: 'line'; speaker: string; ja: string; ko: string }
  | {
      type: 'prompt'
      situation_ko: string
      choices: readonly Choice[]
      /** 이미 골랐다가 틀린 선택지 */
      ruledOut: readonly number[]
      /** 방금 틀렸을 때 마스터가 해 주는 말 */
      help?: { why_ko: string; hint_ko: string }
    }
  | {
      type: 'reply'
      result: 'correct' | 'particle'
      said: string
      /** 올바른 문장 */
      answer: string
      why_ko?: string
    }
  | { type: 'end'; expressions: readonly string[] }

/** 4단계에서 타이핑, 6단계에서 말하기를 추가한다. */
export type PlayerAnswer = { type: 'choice'; id: number }

/**
 * 대화를 이끄는 쪽. 화면은 이 인터페이스만 쓴다.
 * 지금은 대본을 따라가지만, 나중에 AI 자유 대화로 바꿀 수 있게 모두 비동기로 둔다.
 */
export interface DialogueEngine {
  start(): Promise<Step>
  /** 대사나 답변 확인을 넘긴다. */
  next(): Promise<Step>
  answer(answer: PlayerAnswer): Promise<Step>
}

export class ScriptedDialogueEngine implements DialogueEngine {
  readonly #scene: Scene
  readonly #register: Register
  readonly #shuffle: <T>(items: readonly T[]) => T[]
  #node: SceneNode | undefined
  #choices: Choice[] = []
  #ruledOut: number[] = []

  constructor(scene: Scene, register: Register, shuffle: <T>(items: readonly T[]) => T[] = shuffled) {
    this.#scene = scene
    this.#register = register
    this.#shuffle = shuffle
  }

  async start(): Promise<Step> {
    return this.#enter(this.#scene.start)
  }

  async next(): Promise<Step> {
    if (!this.#node) throw new Error('이미 끝난 대화')
    return this.#enter(this.#node.next)
  }

  async answer({ id }: PlayerAnswer): Promise<Step> {
    const node = this.#node
    if (node?.type !== 'player') throw new Error('답할 차례가 아님')
    const { choices, hints_ko } = node[this.#register]
    const chosen = choices[id]
    const correct = choices.find((choice) => choice.result === 'correct')
    if (!chosen || !correct) throw new Error(`없는 선택지: ${id}`)
    if (chosen.result !== 'wrong') {
      return { type: 'reply', result: chosen.result, said: chosen.ja, answer: correct.ja, why_ko: chosen.why_ko }
    }
    if (!this.#ruledOut.includes(id)) this.#ruledOut = [...this.#ruledOut, id]
    const hint_ko = hints_ko[Math.min(this.#ruledOut.length, hints_ko.length) - 1] ?? ''
    return { ...this.#prompt(node), help: { why_ko: chosen.why_ko ?? '', hint_ko } }
  }

  #enter(id: string): Step {
    this.#node = this.#scene.nodes.find((node) => node.id === id)
    const node = this.#node
    if (!node) return { type: 'end', expressions: this.#scene.new_expressions }
    if (node.type === 'npc') {
      return { type: 'line', speaker: node.speaker ?? this.#scene.npc, ...node[this.#register] }
    }
    this.#ruledOut = []
    this.#choices = this.#shuffle(node[this.#register].choices.map(({ ja }, i) => ({ id: i, ja })))
    return this.#prompt(node)
  }

  #prompt(node: PlayerNode): Step & { type: 'prompt' } {
    return { type: 'prompt', situation_ko: node.situation_ko, choices: this.#choices, ruledOut: this.#ruledOut }
  }
}

function shuffled<T>(items: readonly T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}
