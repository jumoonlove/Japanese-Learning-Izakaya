import { z } from 'zod'

const id = z.string().regex(/^[a-z0-9_]+$/)
const text = z.string().min(1)
const line = z.strictObject({ ja: text, ko: text })

const choice = z
  .strictObject({ ja: text, result: z.enum(['correct', 'particle', 'wrong']), why_ko: text.optional() })
  .refine((c) => (c.result === 'correct') === (c.why_ko === undefined), '정답이 아닌 선택지에만 why_ko가 있어야 함')

const answers = z.strictObject({
  accept: z.array(text).min(1),
  choices: z
    .array(choice)
    .min(3)
    .refine((choices) => choices.filter((c) => c.result === 'correct').length === 1, '정답 선택지는 하나여야 함'),
  hints_ko: z.array(text).min(1),
})

const npcNode = z.strictObject({
  id,
  type: z.literal('npc'),
  /** 비우면 장면의 손님이 말한다. 마스터가 끼어들 때 적는다. */
  speaker: id.optional(),
  next: id,
  polite: line,
  casual: line,
})
const playerNode = z.strictObject({
  id,
  type: z.literal('player'),
  /** 처음 보여줄 답변 방식. 선택지로는 언제든 바꿀 수 있다. */
  input: z.enum(['choice', 'typing', 'speech']),
  next: id,
  situation_ko: text,
  polite: answers,
  casual: answers,
})

export const sceneSchema = z.strictObject({
  id,
  npc: id,
  place: id,
  required_level: z.number().int().min(1).max(5),
  title_ko: text,
  start: id,
  new_expressions: z.array(id).min(1),
  nodes: z.array(z.discriminatedUnion('type', [npcNode, playerNode])).min(1),
})

export const expressionsSchema = z.array(z.strictObject({ id, polite: line, casual: line }))

export const catalogSchema = z.array(z.strictObject({ id, ja: text, ko: text, aliases: z.array(text).min(1) }))

export type Scene = z.infer<typeof sceneSchema>
export type SceneNode = Scene['nodes'][number]
export type PlayerNode = z.infer<typeof playerNode>
export type Expression = z.infer<typeof expressionsSchema>[number]
