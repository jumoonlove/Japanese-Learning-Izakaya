import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { lantern } from '../art/lantern.ts'
import { PixelCanvas } from '../art/PixelCanvas.tsx'
import { isOfflineReady, isStandalone, measureSafeArea, probeOnline } from '../platform/environment.ts'
import { IndexedDbStore } from '../platform/storage.ts'
import { WebSpeechRecognizer } from '../platform/speech.ts'
import { WebTts, type TtsVoice } from '../platform/tts.ts'
import { recordLaunch, type Launches } from './launches.ts'
import {
  CHECKS,
  formatReport,
  OFFLINE_CHECKS,
  ONLINE_CHECKS,
  withResult,
  type CheckId,
  type CheckRecord,
  type Results,
} from './results.ts'
import { SpeechSection } from './SpeechSection.tsx'
import { ScreenTest } from './ScreenTest.tsx'
import { TtsSection } from './TtsSection.tsx'
import { TypingSection } from './TypingSection.tsx'

const store = new IndexedDbStore('izakaya-check')
const tts = new WebTts()
const recognizer = new WebSpeechRecognizer(tts)

export type Report = (id: CheckId, record: CheckRecord) => void

/** 켜질 때 한 번만 읽는다. */
const boot = (async () => {
  const [online, results, launches] = await Promise.all([
    probeOnline(),
    store.get<Results>('results'),
    recordLaunch(store, sessionStorage, new Date().toISOString()),
  ])
  let next = results ?? {}
  if (!online) next = withResult(next, 'offline_launch', false, { passed: true, detail: '인터넷 없이 열림' })
  if (launches.count >= 2) {
    next = withResult(next, 'storage', online, { passed: true, detail: `${launches.count}번째 실행에서 읽음` })
  }
  await store.set('results', next)
  return { online, results: next, launches }
})()

export function CheckScreen({ onClose }: { onClose: () => void }) {
  const [online, setOnline] = useState(true)
  const [results, setResults] = useState<Results>({})
  const [launches, setLaunches] = useState<Launches>()
  const [storageError, setStorageError] = useState('')
  const [offlineReady, setOfflineReady] = useState(false)
  const [voices, setVoices] = useState<TtsVoice[]>()
  const [testingScreen, setTestingScreen] = useState(false)
  const [copied, setCopied] = useState('')
  const reportRef = useRef<HTMLTextAreaElement>(null)
  const standalone = useMemo(isStandalone, [])

  useEffect(() => {
    boot.then(
      (state) => {
        setOnline(state.online)
        setResults(state.results)
        setLaunches(state.launches)
      },
      (error: unknown) => setStorageError(String(error)),
    )
    void tts.japaneseVoices().then(setVoices)
  }, [])

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') void probeOnline().then(setOnline)
    }
    window.addEventListener('online', refresh)
    window.addEventListener('offline', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.removeEventListener('online', refresh)
      window.removeEventListener('offline', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  useEffect(() => {
    if (offlineReady) return
    const check = () => void isOfflineReady().then((ready) => ready && setOfflineReady(true))
    check()
    const timer = setInterval(check, 1000)
    return () => clearInterval(timer)
  }, [offlineReady])

  const report = useCallback<Report>(
    (id, record) => {
      setResults((previous) => {
        const next = withResult(previous, id, online, record)
        store.set('results', next).catch((error: unknown) => setStorageError(String(error)))
        return next
      })
    },
    [online],
  )

  const reportText = formatReport(results, {
    build: __BUILD_ID__,
    standalone,
    userAgent: navigator.userAgent,
    viewport: `${innerWidth}x${innerHeight} @${devicePixelRatio}`,
    insets: measureSafeArea(),
    voices: voices?.map((v) => v.name) ?? [],
    offlineReady,
  })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(reportText)
      setCopied('복사했어요. 대화창에 붙여 넣어 주세요.')
    } catch {
      reportRef.current?.select()
      setCopied('자동 복사가 안 돼요. 아래 글을 길게 눌러 복사해 주세요.')
    }
  }

  const wanted = online ? ONLINE_CHECKS : OFFLINE_CHECKS
  const mode = online ? 'online' : 'offline'

  return (
    <main className="screen check">
      <header>
        <PixelCanvas map={lantern} scale={4} label="붉은 등불" />
        <div>
          <h1>기기 점검</h1>
          <p>
            {standalone ? '홈 화면 앱' : '브라우저 탭'} · {online ? '온라인' : '인터넷 없음'}
          </p>
        </div>
      </header>

      <button type="button" className="quiet" onClick={onClose}>
        돌아가기
      </button>

      <p className={offlineReady ? 'ready' : 'not-ready'} role="status">
        {offlineReady
          ? '오프라인 준비 완료'
          : import.meta.env.DEV
            ? '개발 모드에서는 오프라인을 확인할 수 없어요.'
            : '오프라인 준비 중… 인터넷을 켜 두세요.'}
      </p>

      <ul className="progress" aria-label="확인 현황">
        {wanted.map((id) => {
          const record = results[id]?.[mode]
          return (
            <li key={id} data-state={record ? (record.passed ? 'pass' : 'fail') : 'todo'}>
              {CHECKS[id]} <b>{record ? (record.passed ? '성공' : '실패') : '아직'}</b>
            </li>
          )
        })}
      </ul>

      <section>
        <h2>1. 화면 가림</h2>
        <p>전체 화면이 열리면 네 귀퉁이의 버튼을 모두 눌러 보세요.</p>
        <button type="button" onClick={() => setTestingScreen(true)}>
          화면 테스트 열기
        </button>
      </section>

      <TtsSection tts={tts} voices={voices} report={report} />
      <TypingSection report={report} />
      <SpeechSection recognizer={recognizer} report={report} online={online} />

      <section>
        <h2>5. 저장 유지</h2>
        {storageError ? (
          <p className="error">저장소 오류: {storageError}</p>
        ) : (
          <p>
            이번이 <b>{launches?.count ?? '…'}번째</b> 실행이에요. 앱을 완전히 종료하고 다시 열었을 때 숫자가 늘면 성공으로
            기록돼요.
          </p>
        )}
      </section>

      <section>
        <h2>6. 비행기 모드</h2>
        <ol>
          <li>위에 “오프라인 준비 완료”가 보이는지 확인</li>
          <li>앱을 완전히 종료하고, 비행기 모드 켜기 (와이파이도 끄기)</li>
          <li>앱을 다시 열고 TTS와 키보드를 한 번 더 확인</li>
        </ol>
      </section>

      <section>
        <h2>결과 보내기</h2>
        <button type="button" onClick={() => void copy()}>
          결과 복사
        </button>
        <p role="status">{copied}</p>
        <textarea ref={reportRef} readOnly rows={12} value={reportText} aria-label="점검 결과" />
      </section>

      {testingScreen && (
        <ScreenTest
          onDone={(record) => {
            setTestingScreen(false)
            if (record) report('screen', record)
          }}
        />
      )}
    </main>
  )
}
