import { findRecognition, type RecognitionResultEvent } from '../platform/speech.ts'

export interface Turn {
  status: 'heard' | 'timeout' | 'ended'
  transcript: string
  error?: string
}

export interface OpenMic {
  nextTurn(onInterim: (text: string) => void): Promise<Turn>
  close(): void
}

const SILENCE_MS = 1800
const TURN_TIMEOUT_MS = 12000

/**
 * 음성인식을 한 번만 시작하고 여러 차례 동안 닫지 않는다.
 * iOS 27은 인식이 한 번 끝나면 다음부터 무음만 들어오므로, 아예 끝내지 않으면 되는지 확인한다.
 */
export function openMic(): OpenMic | null {
  const Constructor = findRecognition()
  if (!Constructor) return null
  const recognition = new Constructor()
  recognition.lang = 'ja-JP'
  recognition.interimResults = true
  recognition.continuous = true

  let heard = ''
  let error: string | undefined
  let ended = false
  let onText: () => void = () => {}
  let onEnd: () => void = () => {}

  recognition.addEventListener('result', (event) => {
    heard = Array.from((event as RecognitionResultEvent).results, (r) => r[0]?.transcript ?? '').join('')
    onText()
  })
  recognition.addEventListener('error', (event) => {
    const detail = event as Event & { error?: string; message?: string }
    error = [detail.error, detail.message].filter(Boolean).join(': ')
  })
  recognition.addEventListener('end', () => {
    ended = true
    onEnd()
  })
  recognition.start()

  return {
    nextTurn: (onInterim) =>
      new Promise((resolve) => {
        const before = heard
        let transcript = ''
        const finish = (status: Turn['status']) => {
          clearTimeout(timer)
          onText = onEnd = () => {}
          resolve({ status: transcript ? 'heard' : status, transcript, ...(error && { error }) })
        }
        let timer = setTimeout(() => finish('timeout'), TURN_TIMEOUT_MS)
        onText = () => {
          transcript = heard.startsWith(before) ? heard.slice(before.length) : heard
          if (!transcript) return
          onInterim(transcript)
          clearTimeout(timer)
          timer = setTimeout(() => finish('heard'), SILENCE_MS)
        }
        onEnd = () => finish('ended')
        if (ended) finish('ended')
      }),
    close: () => recognition.abort(),
  }
}
