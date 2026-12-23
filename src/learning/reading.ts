import type { Segment } from '../dialogue/markup.ts'

/** 화면에 한 덩어리로 보여줄 글자와 그 위의 한글 독음 */
export interface ReadingGroup {
  text: string
  hangul?: string
}

const ROWS: Record<string, string> = {
  あいうえお: '아이우에오',
  かきくけこ: '카키쿠케코',
  がぎぐげご: '가기구게고',
  さしすせそ: '사시스세소',
  ざじずぜぞ: '자지즈제조',
  たちつてと: '타치츠테토',
  だぢづでど: '다지즈데도',
  なにぬねの: '나니누네노',
  はひふへほ: '하히후헤호',
  ばびぶべぼ: '바비부베보',
  ぱぴぷぺぽ: '파피푸페포',
  まみむめも: '마미무메모',
  やゆよ: '야유요',
  らりるれろ: '라리루레로',
  わゐゑをゔ: '와이에오부',
  ぁぃぅぇぉ: '아이우에오',
  ゃゅょゎ: '야유요와',
}

const KANA = new Map<string, string>()
for (const [kana, hangul] of Object.entries(ROWS)) {
  ;[...kana].forEach((ch, i) => KANA.set(ch, hangul[i]!))
}
/** 작은 글자와 합쳐 한 소리가 되는 외래어 표기 */
for (const pair of [
  'てぃ티', 'とぅ투', 'でぃ디', 'どぅ두', 'でゅ듀', 'ふぁ파', 'ふぃ피', 'ふぇ페', 'ふぉ포', 'しぇ셰', 'ちぇ체', 'じぇ제',
  'うぃ위', 'うぇ웨', 'うぉ워', 'つぁ차', 'つぃ치', 'つぇ체', 'つぉ초', 'ゔぁ바', 'ゔぃ비', 'ゔぇ베', 'ゔぉ보',
]) {
  KANA.set(pair.slice(0, 2), pair.slice(2))
}

const HANGUL_BASE = 0xac00
const VOWELS = 21
const FINALS = 28
const FINAL_N = 4
const FINAL_M = 16
const FINAL_S = 19
const FINAL_NG = 21

/** し, ち, じ는 이미 '이' 소리가 들어 있어 샤/차/자처럼 적는다. */
for (const base of 'きぎしじちぢにひびぴみり') {
  const syllable = KANA.get(base)!.charCodeAt(0) - HANGUL_BASE
  const initial = Math.floor(syllable / FINALS / VOWELS)
  const medials = 'ちじぢ'.includes(base) ? [0, 13, 8] : [2, 17, 12]
  ;['ゃ', 'ゅ', 'ょ'].forEach((small, i) =>
    KANA.set(base + small, String.fromCharCode(HANGUL_BASE + (initial * VOWELS + medials[i]!) * FINALS)),
  )
}

const toHiragana = (text: string) =>
  text.replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))

/** 받침 없는 마지막 글자에 받침을 붙인다. */
function addFinal(hangul: string, final: number): string {
  const code = hangul.charCodeAt(hangul.length - 1)
  if (Number.isNaN(code) || code < HANGUL_BASE || (code - HANGUL_BASE) % FINALS !== 0) return hangul
  return hangul.slice(0, -1) + String.fromCharCode(code + final)
}

/** ん은 뒤에 오는 소리에 따라 ㅁ, ㄴ, ㅇ으로 들린다. */
function finalOfN(next: string | undefined): number {
  if (next && 'まみむめもばびぶべぼぱぴぷぺぽ'.includes(next)) return FINAL_M
  if (next && 'さしすせそざじずぜぞたちつてとだぢづでどなにぬねのらりるれろ'.includes(next)) return FINAL_N
  return FINAL_NG
}

/** 앞 글자의 독음을 넘겨받아 이어 붙인다. っ, ん이 앞 글자의 받침이 되기 때문이다. */
function convert(reading: string, before: string, next: string | undefined): { before: string; hangul: string } {
  const kana = toHiragana(reading)
  let head = before
  let hangul = ''
  const attach = (final: number) => {
    if (hangul) hangul = addFinal(hangul, final)
    else head = addFinal(head, final)
  }
  for (let i = 0; i < kana.length; i++) {
    const ch = kana.charAt(i)
    const pair = KANA.get(kana.slice(i, i + 2))
    if (pair) {
      hangul += pair
      i++
    } else if (ch === 'っ') attach(FINAL_S)
    else if (ch === 'ん') attach(finalOfN(kana.charAt(i + 1) || next))
    else if (ch === 'ー') hangul += '-'
    else hangul += KANA.get(ch) ?? ''
  }
  return { before: head, hangul }
}

/** 받침이 되는 っ, ん과 장음은 앞 글자와 묶는다. */
const KANA_GROUP = /[ぁ-ゖァ-ヺ][ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]?[っッんンー]*|[^ぁ-ゖァ-ヺー]+|ー/g
const HAS_KANA = /[ぁ-ゖァ-ヺ]/

export function readingGroups(segments: readonly Segment[]): ReadingGroup[] {
  const parts: { text: string; reading: string }[] = []
  for (const segment of segments) {
    if (segment.type === 'slot') throw new Error(`값이 없는 자리: ${segment.name}`)
    if (segment.text === segment.reading) {
      for (const text of segment.text.match(KANA_GROUP) ?? []) parts.push({ text, reading: text })
    } else parts.push({ text: segment.text, reading: segment.reading })
  }

  const groups: ReadingGroup[] = []
  parts.forEach(({ text, reading }, i) => {
    if (!HAS_KANA.test(reading)) {
      groups.push({ text })
      return
    }
    const previous = groups.at(-1)
    const next = parts[i + 1]?.reading.charAt(0)
    const { before, hangul } = convert(reading, previous?.hangul ?? '', next && toHiragana(next))
    if (previous?.hangul) previous.hangul = before
    groups.push(hangul ? { text, hangul } : { text })
  })
  return groups
}
