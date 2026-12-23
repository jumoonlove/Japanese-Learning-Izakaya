import { parseMarkup, type Segment, type Vars } from './markup.ts'

export type Register = 'polite' | 'casual'
export type Accepted = Readonly<Record<Register, readonly string[]>>

export interface CatalogEntry {
  id: string
  ja: string
  aliases: readonly string[]
}

export interface SlotValue {
  /** 사용자가 입력한 그대로 */
  text: string
  /** 목록에 없는 이름이면 null */
  catalog_id: string | null
}

export type Judgement =
  | { result: 'wrong' }
  | {
      result: 'correct' | 'typo' | 'particle' | 'register'
      /** 맞춰 본 정답 문장(표기 포함). 말투가 다르면 지금 말투의 첫 번째 정답이다. */
      answer: string
      slots: Record<string, SlotValue>
    }

/** 표에 없는 문장 끝은 틀린 것으로 본다. `〜。`로 끝나는 정답(인사말 등)에는 붙이지 않는다. */
const ENDINGS = {
  desu: ['', 'ね', 'よ', 'よね', 'かね'],
  politeVerb: ['', 'ね', 'よ', 'よね'],
  casualNoun: ['', 'だ', 'だよ', 'だね', 'だな', 'だよね', 'なんだ', 'なんだよ', 'なんだよね', 'かな', 'かも'],
  casualVerb: ['', 'よ', 'ね', 'な', 'よね', 'んだ', 'んだよ', 'んだよね', 'かな', 'かも'],
}

const PARTICLES = ['から', 'まで', 'より', 'って', 'が', 'を', 'お', 'は', 'わ', 'に', 'へ', 'え', 'で', 'と', 'も', 'の', 'や']
/** 대답 앞에 붙어도 뜻이 달라지지 않는 말 */
const FILLERS = ['こんばんは', 'すみません', 'はじめまして', '初めまして', 'どうも', 'はい', 'いいえ', 'いえ', 'うん', 'ううん', 'ええと', 'えっと', 'ええ', 'じゃあ', 'じゃ', 'あの', 'そうですね', 'そうだね']
const FIRST_PERSON = ['私', 'わたし', 'わたくし', '僕', 'ぼく', '俺', 'おれ', 'あたし']
const NEGATION = /ない|ません|なかった|なく/g
const MAX_TYPOS = 2

const toHiragana = (ch: string) => (/[ァ-ヶ]/.test(ch) ? String.fromCharCode(ch.charCodeAt(0) - 0x60) : ch)
const IGNORED = /[\s\p{P}\p{S}]/u

interface Normalized {
  text: string
  /** 정리된 글자마다 원래 글자의 위치 */
  source: string
  index: number[]
}

/** 표기 차이를 없애되, 이름을 입력한 그대로 되찾을 수 있게 위치를 남긴다. */
function normalize(input: string): Normalized {
  const source = input.normalize('NFKC')
  let text = ''
  const index: number[] = []
  for (let i = 0; i < source.length; i++) {
    const ch = source.charAt(i)
    if (IGNORED.test(ch)) continue
    text += toHiragana(ch.toLowerCase().charAt(0))
    index.push(i)
  }
  return { text, source, index }
}

function rawSlice({ source, index }: Normalized, from: number, to: number): string {
  return source.slice(index[from], index[to - 1]! + 1)
}

export function editDistance(a: string, b: string): number {
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(previous[j]! + 1, row[j - 1]! + 1, previous[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    previous = row
  }
  return previous[b.length]!
}

type Token = { type: 'text' | 'fixed' | 'particle'; options: string[] } | { type: 'slot'; name: string }

/** 이어진 글자와 한자를 한 덩어리로 묶고, 한자/가나 표기를 모두 후보로 만든다. */
function tokenize(segments: readonly Segment[]): Token[] {
  const tokens: Token[] = []
  for (const segment of segments) {
    if (segment.type === 'slot') {
      tokens.push(segment)
      continue
    }
    const spellings = FIRST_PERSON.includes(segment.text) ? FIRST_PERSON : [segment.text]
    if (segment.type === 'ruby') spellings.push(segment.reading)
    if (segment.type === 'particle' && segment.optional) spellings.push('')
    const options = [...new Set(spellings.map((text) => normalize(text).text))]
    const type = segment.type === 'ruby' ? 'text' : segment.type
    const last = tokens.at(-1)
    if (type === 'text' && last?.type === 'text') {
      last.options = last.options.flatMap((head) => options.map((tail) => head + tail))
    } else if (options.some(Boolean)) tokens.push({ type, options })
  }
  return tokens
}

function withEndings(markup: string, register: Register, vars: Vars): Token[][] {
  const segments = parseMarkup(markup, vars)
  const tokens = tokenize(segments)
  const last = segments.at(-1)
  if (!last || markup.endsWith('。')) return [tokens]
  const verbal = last.type === 'fixed' && !/\}\}$/.test(markup)
  if (register === 'polite' && !verbal) return [tokens]
  const endings =
    register === 'casual'
      ? verbal
        ? ENDINGS.casualVerb
        : ENDINGS.casualNoun
      : last.type === 'fixed' && last.text === 'です'
        ? ENDINGS.desu
        : last.type === 'fixed' && /(です|ます|ました|ません|でした)$/.test(last.text)
          ? ENDINGS.politeVerb
          : ['']
  return endings.map((ending) => (ending ? [...tokens, { type: 'fixed', options: [ending] }] : tokens))
}

interface Match {
  particles: number
  typos: number
  free: number
  slots: Record<string, SlotValue>
}

/** 조사 오류로도 오타로도 볼 수 있으면 조사 오류로 본다. 배울 것이 있는 쪽이기 때문이다. */
const cost = (match: Match) => match.particles * 2 + match.typos * 3 + match.free
const better = (a: Match | null, b: Match | null) => (!a ? b : !b ? a : cost(b) < cost(a) ? b : a)

/** 목록에 없는 이름으로 받지 않을 말: 틀린 문장이나 '모르겠어요' 같은 대답 */
const NOT_A_NAME =
  /すき|好き|きらい|嫌い|です|ます|ません|でした|ました|だよ|だね|ない$|^(なに|なん|何|これ|それ|あれ|どれ|はい|いいえ|うん|ううん|わからない|しらない|とくに|特に|おぼえて|覚えて)|(が|を|は|に|へ|も|って)$/

function matchSlot(input: Normalized, from: number, to: number, catalog: readonly CatalogEntry[]): Match | null {
  const name = input.text.slice(from, to)
  const text = rawSlice(input, from, to)
  let brokenSentence = false
  for (const entry of catalog) {
    for (const alias of [entry.ja, ...entry.aliases]) {
      const expected = normalize(alias).text
      // 아는 작품 이름 뒤에 조사가 이어지면 새 이름이 아니라 틀린 문장이다. 예: ナルトが月
      if (name.startsWith(expected) && /^[がをはにもの]/.test(name.slice(expected.length))) brokenSentence = true
      const typos = expected === name ? 0 : expected.length >= 5 && editDistance(expected, name) === 1 ? 1 : -1
      if (typos >= 0) return { particles: 0, typos, free: 0, slots: { ['']: { text, catalog_id: entry.id } } }
    }
  }
  if (brokenSentence || name.length > 24 || NOT_A_NAME.test(name)) return null
  return { particles: 0, typos: 0, free: 1, slots: { ['']: { text, catalog_id: null } } }
}

function matchToken(
  token: Token,
  input: Normalized,
  from: number,
  to: number,
  catalogs: Readonly<Record<string, readonly CatalogEntry[]>>,
): Match | null {
  const part = input.text.slice(from, to)
  if (token.type === 'slot') {
    if (!part) return null
    const match = matchSlot(input, from, to, catalogs[token.name] ?? [])
    return match && { ...match, slots: { [token.name]: match.slots['']! } }
  }
  const exact = { particles: 0, typos: 0, free: 0, slots: {} }
  if (token.options.includes(part)) return exact
  if (token.type === 'particle') return part === '' || PARTICLES.includes(part) ? { ...exact, particles: 1 } : null
  if (token.type === 'fixed') return null
  let best: Match | null = null
  for (const option of token.options) {
    const typos = editDistance(option, part)
    // 짧은 말은 한 글자만 달라도 다른 말이 된다. 부정이 생기거나 사라지는 것도 오타가 아니다.
    const allowed = Math.min(MAX_TYPOS, Math.floor(option.length / 3))
    const sameNegation = (option.match(NEGATION)?.length ?? 0) === (part.match(NEGATION)?.length ?? 0)
    if (typos <= allowed && sameNegation) best = better(best, { ...exact, typos })
  }
  return best
}

function matchTokens(
  tokens: readonly Token[],
  input: Normalized,
  catalogs: Readonly<Record<string, readonly CatalogEntry[]>>,
): Match | null {
  const memo = new Map<number, Match | null>()
  const length = input.text.length
  const from = (index: number, position: number): Match | null => {
    const token = tokens[index]
    if (!token) return position === length ? { particles: 0, typos: 0, free: 0, slots: {} } : null
    const key = index * (length + 1) + position
    const known = memo.get(key)
    if (known !== undefined) return known
    let best: Match | null = null
    for (let end = position; end <= length; end++) {
      const here = matchToken(token, input, position, end, catalogs)
      const rest = here && from(index + 1, end)
      if (!here || !rest) continue
      best = better(best, {
        particles: here.particles + rest.particles,
        typos: here.typos + rest.typos,
        free: here.free + rest.free,
        slots: { ...here.slots, ...rest.slots },
      })
    }
    memo.set(key, best)
    return best
  }
  const match = from(0, 0)
  return match && match.typos <= MAX_TYPOS ? match : null
}

export interface JudgeOptions {
  accepted: Accepted
  register: Register
  vars?: Vars
  /** 자리 이름 → 작품·가수 목록 */
  catalogs?: Readonly<Record<string, readonly CatalogEntry[]>>
}

export function judge(input: string, { accepted, register, vars = {}, catalogs = {} }: JudgeOptions): Judgement {
  const whole = normalize(input)
  if (!whole.text) return { result: 'wrong' }
  const inputs = [whole]
  for (const filler of FILLERS) {
    if (whole.text.startsWith(filler) && whole.text.length > filler.length) {
      inputs.push({ ...whole, text: whole.text.slice(filler.length), index: whole.index.slice(filler.length) })
    }
  }

  const find = (style: Register): { match: Match; answer: string } | null => {
    let best: { match: Match; answer: string } | null = null
    for (const answer of accepted[style]) {
      for (const tokens of withEndings(answer, style, vars)) {
        for (const candidate of inputs) {
          const match = matchTokens(tokens, candidate, catalogs)
          if (match && (!best || cost(match) < cost(best.match))) best = { match, answer }
        }
      }
    }
    return best
  }

  const current = find(register)
  if (current) {
    const { match, answer } = current
    const result = match.particles ? 'particle' : match.typos ? 'typo' : 'correct'
    return { result, answer, slots: match.slots }
  }
  const other = find(register === 'polite' ? 'casual' : 'polite')
  const first = accepted[register][0]
  if (other && first !== undefined) return { result: 'register', answer: first, slots: other.match.slots }
  return { result: 'wrong' }
}
