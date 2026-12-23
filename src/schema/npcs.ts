import { z } from 'zod'
import { SLOTS } from './items.ts'

const id = z.string().regex(/^[a-z0-9_]+$/)

export const placesSchema = z.array(
  z.strictObject({
    id,
    name_ko: z.string().min(1),
    // 장소 추가와 해금은 나중에 만든다. 지금은 형식만 둔다.
    unlock: z.strictObject({ type: z.literal('default') }),
  }),
)

export const npcSchema = z.strictObject({
  id,
  role: z.enum(['guest', 'master']),
  place: id,
  /** TTS로 읽고 독음을 붙일 수 있게 가타카나로 적는다. */
  name_ja: z.string().regex(/^[ァ-ヺー]+$/),
  name_ko: z.string().min(1),
  intro_ko: z.string().min(1),
  /** TTS 목소리 높낮이. 1이 보통 */
  voice_pitch: z.number().min(0.5).max(1.5),
  appearance: z.record(z.enum(SLOTS), id),
})
export const npcsSchema = z.array(npcSchema)

export type Npc = z.infer<typeof npcSchema>
export type Place = z.infer<typeof placesSchema>[number]
