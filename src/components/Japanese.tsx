import { Fragment } from 'react'
import { parseMarkup, type Vars } from '../dialogue/markup.ts'
import { readingGroups } from '../learning/reading.ts'

interface Props {
  markup: string
  vars?: Vars
  /** 한글 독음을 위에 붙일지 */
  reading: boolean
}

export function Japanese({ markup, vars, reading }: Props) {
  const groups = readingGroups(parseMarkup(markup, vars))
  return (
    <span lang="ja" className="ja">
      {groups.map(({ text, hangul }, i) =>
        reading && hangul ? (
          <ruby key={i}>
            {text}
            <rt lang="ko">{hangul}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{text}</Fragment>
        ),
      )}
    </span>
  )
}

/** 한국어 설명 속에 섞인 일본어. 독음은 붙이지 않고 한자 표기만 푼다. */
export function KoreanNote({ text, vars }: { text: string; vars?: Vars }) {
  return (
    <>
      {parseMarkup(text, vars).map((segment, i) =>
        segment.type === 'ruby' ? (
          <ruby key={i} lang="ja">
            {segment.text}
            <rt>{segment.reading}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{segment.type === 'slot' ? '' : segment.text}</Fragment>
        ),
      )}
    </>
  )
}
