import type { Insets } from '../platform/environment.ts'

export const CHECKS = {
  screen: '화면 가림',
  tts_normal: 'TTS 보통',
  tts_slow: 'TTS 느리게',
  keyboard: '일본어 키보드',
  dictation: '키보드 받아쓰기',
  speech_cue: '음성인식 방법 1',
  speech_open: '음성인식 방법 2',
  storage: '저장 유지',
  offline_launch: '오프라인 실행',
} as const

export type CheckId = keyof typeof CHECKS

export interface CheckRecord {
  passed: boolean
  detail: string
}

/** 온라인과 비행기 모드 결과를 따로 남긴다. */
export type Results = Partial<Record<CheckId, { online?: CheckRecord; offline?: CheckRecord }>>

/** 음성인식은 인터넷이 필요할 수 있어 비행기 모드 확인에서 뺀다. */
export const OFFLINE_CHECKS: readonly CheckId[] = ['offline_launch', 'tts_normal', 'keyboard', 'storage']
export const ONLINE_CHECKS: readonly CheckId[] = [
  'screen',
  'tts_normal',
  'tts_slow',
  'keyboard',
  'dictation',
  'speech_cue',
  'speech_open',
  'storage',
]

export function withResult(results: Results, id: CheckId, online: boolean, record: CheckRecord): Results {
  return { ...results, [id]: { ...results[id], [online ? 'online' : 'offline']: record } }
}

export interface ReportContext {
  build: string
  standalone: boolean
  userAgent: string
  viewport: string
  insets: Insets
  voices: readonly string[]
  offlineReady: boolean
}

function line(id: CheckId, record: CheckRecord | undefined): string {
  if (!record) return `- ${CHECKS[id]}: 미확인`
  return `- ${CHECKS[id]}: ${record.passed ? '성공' : '실패'} (${record.detail})`
}

export function formatReport(results: Results, context: ReportContext): string {
  const { top, right, bottom, left } = context.insets
  return [
    `[이자카야 기기 점검] ${context.standalone ? '홈 화면 앱' : '브라우저 탭'} / 빌드 ${context.build}`,
    `화면 ${context.viewport}, 안전 영역 위${top} 오른쪽${right} 아래${bottom} 왼쪽${left}`,
    `일본어 음성: ${context.voices.join(', ') || '없음'}`,
    `오프라인 준비: ${context.offlineReady ? '완료' : '안 됨'}`,
    '',
    '온라인',
    ...ONLINE_CHECKS.map((id) => line(id, results[id]?.online)),
    '',
    '비행기 모드',
    ...OFFLINE_CHECKS.map((id) => line(id, results[id]?.offline)),
    '',
    context.userAgent,
  ].join('\n')
}
