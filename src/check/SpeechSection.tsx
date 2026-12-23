import { useEffect, useRef, useState } from 'react'
import { WebSpeechRecognizer } from '../platform/speech.ts'
import type { Tts } from '../platform/tts.ts'
import type { Report } from './CheckScreen.tsx'
import { openMic, type OpenMic } from './openMic.ts'

const recognizer = new WebSpeechRecognizer()
const ROUNDS = 3
/** 안내 음성이 끝난 뒤 이만큼 기다렸다가 듣는다. 아이패드에서 됐다는 보고를 따른 값이다. */
const CUE_GAP_MS = 400

type Method = 'speech_cue' | 'speech_open'

/** 한 번 실패하면 앱을 끌 때까지 마이크가 먹통이라, 앱을 켠 뒤 처음 쓴 방법만 시험할 수 있게 한다. */
let usedMethod: Method | null = null

interface Props {
  tts: Tts
  report: Report
  online: boolean
}

export function SpeechSection({ tts, report, online }: Props) {
  const mic = useRef<OpenMic | null>(null)
  const heard = useRef<string[]>([])
  const [used, setUsed] = useState(usedMethod)
  const [count, setCount] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => () => mic.current?.close(), [])

  const begin = (method: Method) => {
    usedMethod = method
    setUsed(method)
    setBusy(true)
  }

  const cue = async () => {
    setMessage('잠깐만요…')
    const { status } = await tts.speak('どうぞ', { rate: 1 })
    await new Promise((resolve) => setTimeout(resolve, CUE_GAP_MS))
    setMessage('지금 말하세요!')
    return status
  }

  const add = (method: Method, ok: boolean, detail: string) => {
    heard.current.push(`${ok ? '○' : '×'} ${detail}`)
    setCount(heard.current.length)
    report(method, {
      passed: heard.current.length >= ROUNDS && heard.current.every((line) => line.startsWith('○')),
      detail: heard.current.join(' / '),
    })
  }

  const listenAfterCue = async () => {
    begin('speech_cue')
    const cueStatus = await cue()
    const result = await recognizer.listen((text) => setMessage(`듣는 중… ${text}`)).result
    const ok = result.status === 'heard'
    add(
      'speech_cue',
      ok,
      ok ? result.transcript : [result.status, result.error, result.message, `안내 ${cueStatus}`].filter(Boolean).join(' '),
    )
    setMessage(ok ? `들었어요: ${result.transcript}` : '듣지 못했어요.')
    setBusy(false)
  }

  const listenWithOpenMic = async () => {
    begin('speech_open')
    mic.current = openMic()
    for (let round = 1; mic.current && round <= ROUNDS; round++) {
      const cueStatus = await cue()
      const turn = await mic.current.nextTurn((text) => setMessage(`듣는 중… ${text}`))
      const ok = turn.status === 'heard'
      add('speech_open', ok, ok ? turn.transcript : [turn.status, turn.error, `안내 ${cueStatus}`].filter(Boolean).join(' '))
      if (!ok) break
    }
    mic.current?.close()
    mic.current = null
    setMessage('끝났어요.')
    setBusy(false)
  }

  const supported = recognizer.isSupported()
  const canUse = (method: Method) => supported && online && !busy && (used === null || used === method)

  return (
    <section>
      <h2>4. 음성인식 연속으로 하기</h2>
      <p className="ja" lang="ja">
        おすすめは
        <ruby>
          何<rt>난</rt>
        </ruby>
        ですか
      </p>
      <p>
        「どうぞ」가 들린 뒤 <b>지금 말하세요!</b>가 뜨면 위 문장을 말해 주세요.
      </p>
      <button type="button" disabled={!canUse('speech_cue')} onClick={() => void listenAfterCue()}>
        방법 1: 3번 누르기 ({used === 'speech_cue' ? count : 0} / {ROUNDS})
      </button>
      <button
        type="button"
        disabled={!canUse('speech_open') || used === 'speech_open'}
        onClick={() => void listenWithOpenMic()}
      >
        방법 2: 한 번 누르고 3번 말하기 ({used === 'speech_open' ? count : 0} / {ROUNDS})
      </button>
      <p role="status">
        {!supported
          ? '이 브라우저는 음성인식을 지원하지 않아요.'
          : online
            ? message
            : '비행기 모드에서는 확인하지 않아도 돼요.'}
      </p>
      {used && !busy && <p>다른 방법은 앱을 완전히 종료했다가 다시 열면 시험할 수 있어요.</p>}
      <p className="note">말한 소리는 글자로 바꾸기 위해 Apple 같은 브라우저 제조사의 서버로 전송될 수 있어요.</p>
    </section>
  )
}
