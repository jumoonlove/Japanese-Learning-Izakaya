import { expect, it } from 'vitest'
import { formatReport, withResult } from '../src/check/results.ts'

it('온라인과 비행기 모드 결과를 섞지 않는다', () => {
  let results = withResult({}, 'tts_normal', true, { passed: true, detail: 'Kyoko' })
  results = withResult(results, 'tts_normal', false, { passed: false, detail: 'not-started' })
  const report = formatReport(results, {
    build: 'abc',
    standalone: true,
    userAgent: 'UA',
    viewport: '390x844 @3',
    insets: { top: 59, right: 0, bottom: 34, left: 0 },
    voices: [],
    offlineReady: true,
  })
  const [online, offline] = report.split('비행기 모드')
  expect(online).toContain('TTS 보통: 성공 (Kyoko)')
  expect(offline).toContain('TTS 보통: 실패 (not-started)')
  expect(report).toContain('일본어 음성: 없음')
})
