import { z } from 'zod'

export const SLOTS = ['skin', 'eyes', 'hair', 'hair_color', 'top_color', 'bottom_color', 'hat', 'glasses'] as const
/** 색을 고르는 칸. [기본색, 그늘색]이 있어야 한다. */
export const COLOR_SLOTS: readonly string[] = ['skin', 'hair_color', 'top_color', 'bottom_color']

const color = z.string().regex(/^#[0-9a-f]{6}$/)

export const itemSchema = z
  .strictObject({
    id: z.string().regex(/^[a-z0-9_]+$/),
    slot: z.enum(SLOTS),
    name_ko: z.string().min(1),
    colors: z.tuple([color, color]).optional(),
    // 대화 보상으로 해금하는 조건은 나중에 여기에 종류를 추가한다.
    unlock: z.strictObject({ type: z.literal('default') }),
  })
  .refine((item) => COLOR_SLOTS.includes(item.slot) === (item.colors !== undefined), '색 칸에만 colors가 있어야 함')

export const itemsSchema = z
  .array(itemSchema)
  .refine((items) => new Set(items.map((item) => item.id)).size === items.length, 'id가 겹침')
  .refine((items) => SLOTS.every((slot) => items.some((item) => item.slot === slot)), '항목이 없는 칸이 있음')

export type Item = z.infer<typeof itemSchema>
export type Slot = Item['slot']
