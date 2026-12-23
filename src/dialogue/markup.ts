/**
 * 대화 데이터의 표기를 해석한다.
 *   {好|す}   한자와 읽기
 *   [は|わ]   조사와 실제 발음. 발음이 같으면 [が], 말하지 않아도 되면 [を?]
 *   <です>    오타를 봐주지 않는 부분 (문장 끝, 부정)
 *   {{player}} 바꿔 넣는 값
 */
export type Segment =
  | { type: 'text' | 'ruby' | 'fixed'; text: string; reading: string }
  | { type: 'particle'; text: string; reading: string; optional: boolean }
  /** 값이 정해지지 않은 자리. 정답 판정에서 작품·가수 이름을 받는다. */
  | { type: 'slot'; name: string }

export type Vars = Readonly<Record<string, string>>

const TOKEN = /\{\{([\w.]+)\}\}|\{([^{}|]+)\|([^{}|]+)\}|\[([^[\]|?]+)(?:\|([^[\]|?]+))?(\?)?\]|<([^<>]+)>|([^{}[\]<>|]+)/gy

export function parseMarkup(markup: string, vars: Vars = {}): Segment[] {
  const segments: Segment[] = []
  let end = 0
  for (const match of markup.matchAll(TOKEN)) {
    const [whole, variable, kanji, kanjiReading, particle, particleReading, optional, fixed, text] = match
    end = match.index + whole.length
    if (variable) {
      const value = vars[variable]
      segments.push(
        value === undefined ? { type: 'slot', name: variable } : { type: 'fixed', text: value, reading: value },
      )
    } else if (kanji && kanjiReading) segments.push({ type: 'ruby', text: kanji, reading: kanjiReading })
    else if (particle) {
      segments.push({
        type: 'particle',
        text: particle,
        reading: particleReading ?? particle,
        optional: optional !== undefined,
      })
    } else if (fixed) segments.push({ type: 'fixed', text: fixed, reading: fixed })
    else if (text) segments.push({ type: 'text', text, reading: text })
  }
  if (end !== markup.length) throw new Error(`표기가 잘못됨: ${markup} (${end + 1}번째 글자)`)
  return segments
}

/** 화면과 TTS에 쓰는, 표기를 걷어낸 문장 */
export function toPlainText(markup: string, vars: Vars = {}): string {
  return parseMarkup(markup, vars)
    .map((segment) => {
      if (segment.type === 'slot') throw new Error(`값이 없는 자리: ${segment.name}`)
      return segment.text
    })
    .join('')
}
