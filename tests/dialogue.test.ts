import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { scenes } from '../src/dialogue/content.ts'
import { ScriptedDialogueEngine, type Step } from '../src/dialogue/engine.ts'
import type { Register } from '../src/dialogue/judge.ts'
import { IndexedDbStore } from '../src/platform/storage.ts'
import {
  emptyProgress,
  finishScene,
  levelOf,
  levelRatio,
  loadProgress,
  localDate,
  registerFor,
  saveProgress,
  xpOf,
} from '../src/progress/progress.ts'

const scene = scenes.find((s) => s.id === 'haruto_01')!
const engine = (register: Register) => new ScriptedDialogueEngine(scene, register, (items) => [...items])

describe('대본 엔진', () => {
  it.each(['polite', 'casual'] as const)('%s로 처음부터 끝까지 진행된다', async (register) => {
    const dialogue = engine(register)
    let step: Step = await dialogue.start()
    const speakers = new Set<string>()
    let answers = 0
    while (step.type !== 'end') {
      if (step.type === 'line') speakers.add(step.speaker)
      if (step.type === 'prompt') {
        answers++
        step = await dialogue.answer({ type: 'choice', id: 0 })
      } else step = await dialogue.next()
    }
    expect(answers).toBe(8)
    expect([...speakers]).toEqual(['haruto', 'master'])
    expect(step.expressions).toEqual(scene.new_expressions)
  })

  it('틀리면 이유와 힌트를 주고, 조사만 틀리면 올바른 문장과 함께 넘어간다', async () => {
    const dialogue = engine('polite')
    await dialogue.start()
    await dialogue.next()
    const first = await dialogue.answer({ type: 'choice', id: 1 })
    expect(first).toMatchObject({ type: 'prompt', ruledOut: [1], help: { hint_ko: expect.stringContaining('친절') } })
    const second = await dialogue.answer({ type: 'choice', id: 2 })
    expect(second).toMatchObject({ ruledOut: [1, 2], help: { hint_ko: expect.stringContaining('ます') } })
    expect(await dialogue.answer({ type: 'choice', id: 0 })).toMatchObject({ type: 'reply', result: 'correct' })
    await dialogue.next()
    await dialogue.next()
    expect(await dialogue.answer({ type: 'choice', id: 1 })).toMatchObject({
      type: 'reply',
      result: 'particle',
      answer: '{今日|きょう}[が]{初|はじ}めてです。',
    })
    expect((await dialogue.next()).type).toBe('line')
  })
})

describe('친밀도', () => {
  it('처음 끝내면 레벨이 오르고, 다시 하면 조금만 오른다', () => {
    const once = finishScene(emptyProgress, scene, '2026-12-23')
    expect(levelOf(xpOf(once, 'haruto'))).toBe(2)
    const twice = finishScene(once, scene, '2026-12-25')
    expect(xpOf(twice, 'haruto')).toBe(120)
    expect(twice.npcs.haruto?.cleared).toEqual(['haruto_01'])
    expect(twice.expressions.yoroshiku).toEqual({ learned: '2026-12-23' })
  })
  it('Lv3부터 반말이고 Lv5가 끝이다', () => {
    expect([0, 199, 200].map(registerFor)).toEqual(['polite', 'polite', 'casual'])
    expect([0, 100, 200, 350, 500, 9999].map(levelOf)).toEqual([1, 2, 3, 4, 5, 5])
    expect([levelRatio(0), levelRatio(150), levelRatio(9999)]).toEqual([0, 0.5, 1])
  })
  it('저장하고 다시 읽는다', async () => {
    expect(await loadProgress(new IndexedDbStore('p'))).toEqual(emptyProgress)
    const progress = finishScene(emptyProgress, scene, localDate(new Date(2026, 0, 5)))
    await saveProgress(new IndexedDbStore('p'), progress)
    expect(await loadProgress(new IndexedDbStore('p'))).toEqual(progress)
    expect(progress.expressions.yoroshiku?.learned).toBe('2026-01-05')
  })
})
