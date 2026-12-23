import { describe, expect, it } from 'vitest'
import anime from '../data/catalogs/anime.json' with { type: 'json' }
import { judge, type Accepted, type Register } from '../src/dialogue/judge.ts'
import { parseMarkup, toPlainText } from '../src/dialogue/markup.ts'
import { readingGroups } from '../src/learning/reading.ts'

const favorite: Accepted = {
  polite: ['{{work}}[が]{好|す}き<です>', '{{work}}<です>'],
  casual: ['{{work}}[が?]{好|す}き', '{{work}}'],
}
const say = (input: string, register: Register, accepted = favorite) =>
  judge(input, { accepted, register, vars: { player: 'ユウ' }, catalogs: { work: anime } })
const work = (input: string, register: Register) => {
  const judged = say(input, register)
  return judged.result === 'wrong' ? 'wrong' : judged.slots.work
}

describe('정답', () => {
  it.each([
    ['ナルトが好きです', 'polite'],
    ['なるとがすきです。', 'polite'],
    ['「NARUTO」が好きですよ！', 'polite'],
    ['ナルトですね', 'polite'],
    ['えっと、ナルトが好きですね', 'polite'],
    ['ナルト', 'casual'],
    ['ナルトかな', 'casual'],
    ['ナルトだよ', 'casual'],
    ['ナルト好き', 'casual'],
    ['ナルトが好きだな', 'casual'],
    ['ナルトが好きかも', 'casual'],
  ] as const)('%s (%s)', (input, register) => {
    expect(say(input, register).result).toBe('correct')
  })
})

describe('문법이 틀리면 오답', () => {
  it.each([
    ['ナルトが好きます', 'polite'],
    ['ナルトが好きます', 'casual'],
    ['ワンピースが好きます', 'casual'],
    ['ナルトが好きな', 'casual'],
    ['ナルトですか', 'polite'],
    ['ナルトが好きじゃないです', 'polite'],
    ['ナルトが好きじゃない', 'casual'],
    ['ナルトが好きではありません', 'polite'],
    ['ナルトが嫌いです', 'polite'],
    ['わからない', 'casual'],
    ['', 'polite'],
    ['。', 'polite'],
  ] as const)('%s (%s)', (input, register) => {
    expect(say(input, register).result).toBe('wrong')
  })
})

describe('조사와 말투와 오타', () => {
  it('조사만 틀리면 진행하고 올바른 문장을 알려준다', () => {
    expect(say('ナルトを好きです', 'polite')).toMatchObject({ result: 'particle', answer: favorite.polite[0] })
    expect(say('ナルト好きです', 'polite').result).toBe('particle')
    expect(say('ナルトを好き', 'casual').result).toBe('particle')
  })
  it('생략해도 되는 조사는 빼도 정답이지만, 다른 조사로 바꾸면 조사 오류다', () => {
    expect(say('ナルト好き', 'casual').result).toBe('correct')
    expect(say('ナルトに好き', 'casual').result).toBe('particle')
  })
  it('말투만 다르면 지금 말투의 문장을 알려준다', () => {
    expect(say('ナルトが好きです', 'casual')).toMatchObject({ result: 'register', answer: favorite.casual[0] })
    expect(say('ナルト', 'polite').result).toBe('register')
  })
  const tea: Accepted = { polite: ['おすすめ[は|わ]{何|なん}<ですか>'], casual: ['おすすめ[は|わ]{何|なに}'] }
  it('긴 말의 한 글자 오타는 봐주고, 짧은 말은 봐주지 않는다', () => {
    expect(say('おすずめは何ですか', 'polite', tea).result).toBe('typo')
    expect(say('ナルトが月です', 'polite').result).toBe('wrong')
    expect(say('ナルトがつきです', 'polite').result).toBe('wrong')
  })
  it('は를 わ로 써도 조사 오류로 본다', () => {
    expect(say('おすすめわなんですか', 'polite', tea).result).toBe('particle')
  })
  it('인사말처럼 。로 끝나는 정답에는 문장 끝을 붙이지 않는다', () => {
    const cheers: Accepted = { polite: ['{乾杯|かんぱい}。'], casual: ['{乾杯|かんぱい}。'] }
    expect(say('かんぱーい！', 'casual', cheers).result).toBe('typo')
    expect(say('乾杯だよ', 'casual', cheers).result).toBe('wrong')
  })
  it('이름은 한 글자도 다르면 안 되고, 나를 부르는 말은 무엇이든 된다', () => {
    const name: Accepted = { polite: ['{私|わたし}[は|わ]{{player}}<です>'], casual: ['{私|わたし}[は|わ]{{player}}'] }
    expect(say('僕はユウです', 'polite', name).result).toBe('correct')
    expect(say('俺はユウだよ', 'casual', name).result).toBe('correct')
    expect(say('私はユウさんです', 'polite', name).result).toBe('wrong')
  })
})

describe('작품 이름', () => {
  it.each(['ナルトが好きです', 'なるとが好きです', 'narutoが好きです', 'ＮＡＲＵＴＯが好きです'])('별칭: %s', (input) => {
    expect(work(input, 'polite')).toMatchObject({ catalog_id: 'naruto' })
  })
  it('기호가 든 제목과 약칭도 알아듣는다', () => {
    expect(work('HUNTER×HUNTERです', 'polite')).toMatchObject({ catalog_id: 'hunter_x_hunter' })
    expect(work('ハンハンかな', 'casual')).toMatchObject({ catalog_id: 'hunter_x_hunter' })
  })
  it('목록에 없는 이름은 입력한 그대로 기억한다', () => {
    expect(work('「Sci-Fi ハリー」が好きです', 'polite')).toEqual({ text: 'Sci-Fi ハリー', catalog_id: null })
    expect(work('進撃の巨人', 'casual')).toEqual({ text: '進撃の巨人', catalog_id: null })
  })
})

describe('한글 독음', () => {
  const read = (markup: string) =>
    readingGroups(parseMarkup(markup, { player: 'ジョン' }))
      .map((g) => g.hangul ?? '')
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim()
  it.each([
    ['こんばん[は|わ]', '콤 방 와'],
    ['いらっしゃい', '이 랏 샤 이'],
    ['{大学生|だいがくせい}です', '다이가쿠세이 데 스'],
    ['{韓国|かんこく}[から]', '캉코쿠 카 라'],
    ['{行|い}って', '잇 테'],
    ['ビール、ください', '비- 루 쿠 다 사 이'],
    ['{日本|にほん}[の]', '니혼 노'],
    ['{{player}}さん', '존 상'],
    ['パーティー', '파- 티-'],
    ['コナン[が]', '코 낭 가'],
  ])('%s → %s', (markup, expected) => {
    expect(read(markup)).toBe(expected)
  })
  it('표기를 걷어낸 문장과 잘못된 표기', () => {
    expect(toPlainText('{{player}}さん、{好|す}き<です>[ね]', { player: 'ユウ' })).toBe('ユウさん、好きですね')
    expect(() => parseMarkup('{好|す')).toThrow('표기가 잘못됨')
  })
})
