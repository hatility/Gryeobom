import { useEffect, useState } from 'react'
import { todayKst } from './store'
import { siteConfig, type SiteConfig } from './api'
import type { Flag } from './flags'

/** 이 묶음이 켜졌는지: 개발 테스트 서버는 늘, 정식은 관리자 ‘실험 기능 스위치’ 에서 켠 것만. any = 하나라도 */
export const labOn = (c: SiteConfig, key: Flag | 'any') => !!c.dev || (key === 'any' ? !!c.flags?.length : !!c.flags?.includes(key))

/** 실험 기능이 켜졌는지 (묶음: src/flags.ts) */
export function useLabs(key: Flag | 'any') {
  const [on, setOn] = useState(false)
  useEffect(() => {
    siteConfig().then((c) => setOn(labOn(c, key)))
  }, [key])
  return on
}

/** 내 기록 모두 내려받기 (JSON 파일 하나) */
export async function downloadMyData() {
  const res = await fetch('/api/me/export', { credentials: 'same-origin' })
  if (!res.ok) throw new Error('내려받지 못했어요. 잠시 뒤에 다시 해 볼까요?')
  const data = await res.json()
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `그려봄-내기록-${todayKst()}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  // 1.3.2: 순간 표는 CSV 로도 (엑셀에서 바로 열어 보게) — 그래프 · 때 · 순간 · 마음 · 감정 · 설명
  const rows: (string | number)[][] = [['그래프', '때', '순간', '마음(-5~5)', '감정', '설명']]
  for (const g of (data.graphs ?? []) as { title: string; timeScale: string; entries: { timePoint: number; title: string; emotionScore: number; emotionLabel: string; description: string }[] }[]) {
    for (const e of g.entries ?? []) rows.push([g.title || '나의 작은 인생 이야기', g.timeScale === 'age' ? `${e.timePoint}살` : String(e.timePoint), e.title, e.emotionScore, e.emotionLabel, e.description])
  }
  if (rows.length > 1) setTimeout(() => downloadCsv(`그려봄-순간표-${todayKst()}.csv`, rows), 400)
}

/** 표를 CSV 로 (엑셀에서 한글이 깨지지 않게 BOM) */
export function downloadCsv(name: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => { const t = /^[=+\-@\t\r]/.test(String(v)) ? `'${v}` : String(v); return /[",\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t } // 수식 주입 방지
  const blob = new Blob(['\uFEFF' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** 모임 소식을 이 기기에서 읽었는지 (소식 시각으로) */
const NEWS_KEY = (id: string) => `geuryeobom:news:${id}`
export function newsSeen(id: string, at: string) {
  try { return localStorage.getItem(NEWS_KEY(id)) === at } catch { return false }
}
export function markNewsSeen(id: string, at: string) {
  try { localStorage.setItem(NEWS_KEY(id), at) } catch { /* 기억 못 하면 다음에도 새 소식으로 */ }
}
