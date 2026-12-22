/** 표기 차이(전각/반각, 가타카나/히라가나, 공백, 문장부호)를 없앤 비교용 문자열 */
export function normalizeJapanese(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\p{P}]/gu, '')
    .replace(/[ァ-ヶ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
}

export function matchesAny(input: string, accepted: readonly string[]): boolean {
  const normalized = normalizeJapanese(input)
  return accepted.some((text) => normalizeJapanese(text) === normalized)
}
