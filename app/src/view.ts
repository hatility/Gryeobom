// 보기 설정: 화면 밝기(자동 · 밝게 · 늦은 밤)와 글자 크기. 이 기기에만 저장한다.
import { useEffect, useState } from 'react'
import { isQuietHour, seasonOf } from './content.ts'
import { boardCfg } from './boardFrame'
import { api } from './api.ts'
import { withTransition } from './nav'

export type Theme = 'auto' | 'light' | 'dark'
export type TextSize = 'sm' | 'md' | 'lg'
/** quiet: 밤 10시 ~ 새벽 5시엔 조용한 화면 (움직임을 멈추고 더 어둡고 잔잔하게) */
export type Paper = 'plain' | 'lined' | 'grid' | 'kraft'
export interface View { theme: Theme; text: TextSize; quiet: boolean; /** 쉬운 말로 묻기 (실험) */ easy: boolean; /** 종이 결 (1.3.0): 민무늬 · 줄 · 모눈 · 크라프트 */ paper: Paper }

const KEY = 'geuryeobom:view:v1'

export function loadView(): View {
  try {
    // 실험(사이트 지도 보드): 보드 노드 안이면 보드가 고른 밝기 · 글자 크기 (저장된 설정은 그대로)
    const v = { ...JSON.parse(localStorage.getItem(KEY) ?? '{}'), ...(boardCfg?.theme ? { theme: boardCfg.theme } : {}), ...(boardCfg?.text ? { text: boardCfg.text } : {}) }
    return {
      theme: ['auto', 'light', 'dark'].includes(v.theme) ? v.theme : 'auto',
      text: ['sm', 'md', 'lg'].includes(v.text) ? v.text : 'md',
      quiet: v.quiet !== false,
      easy: v.easy === true,
      paper: ['plain', 'lined', 'grid', 'kraft'].includes(v.paper) ? v.paper : 'plain',
    }
  } catch {
    return { theme: 'auto', text: 'md', quiet: true, easy: false, paper: 'plain' }
  }
}

/** 자동이면: 기기가 어두운 화면이거나, 밤 9시 ~ 새벽 5시면 늦은 밤 */
export function resolveTheme(theme: Theme, hour = new Date().getHours()): 'light' | 'dark' {
  if (theme !== 'auto') return theme
  const systemDark = typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  return systemDark || hour >= 21 || hour < 5 ? 'dark' : 'light'
}

export function applyView(v: View) {
  const root = document.documentElement
  root.dataset.theme = resolveTheme(v.theme)
  root.dataset.text = v.text
  if (v.paper && v.paper !== 'plain') root.dataset.paper = v.paper
  else delete root.dataset.paper
  root.dataset.season = seasonOf()
  // 조용한 시간: 밝게로 고정해 둔 사람은 건드리지 않는다
  const quiet = v.quiet && v.theme !== 'light' && isQuietHour()
  if (quiet) {
    root.dataset.theme = 'dark'
    root.dataset.quiet = '1'
  } else delete root.dataset.quiet
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', root.dataset.theme === 'dark' ? '#1f1b19' : '#FFF9F3')
}

export function saveView(v: View) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v))
  } catch {
    /* 저장이 막혀도 이번 화면에는 적용된다 */
  }
  const rm = () => document.documentElement.classList.remove('vt-theme')
  document.documentElement.classList.add('vt-theme')
  const t = withTransition(() => applyView(v))
  if (t?.finished) t.finished.then(rm, rm); else rm()
  window.dispatchEvent(new Event('geuryeobom:view'))
  // 1.3.2: 로그인했으면 계정에도 (다른 기기에서 로그인하면 따라온다). 못 보내도 이 기기에는 적용됨
  if (document.documentElement.dataset.user === '1') api.saveView({ ...v }).catch(() => {})
}
/** 계정에 저장된 보기 설정을 이 기기 것 위에 덮어 쓴다 (로그인 직후 · 처음 열 때) */
export function adoptRemoteView(remote: Partial<Record<keyof View, unknown>> | null | undefined) {
  if (!remote || !Object.keys(remote).length) return
  try { localStorage.setItem(KEY, JSON.stringify({ ...loadView(), ...remote })) } catch { /* 저장이 막혀도 이번 화면에는 적용 */ }
  applyView(loadView())
  window.dispatchEvent(new Event('geuryeobom:view'))
}

/** 쉬운 말로 묻기가 켜졌는지 (보기 설정을 바꾸면 바로 따라온다) */
export function useEasy() {
  const [easy, setEasy] = useState(() => loadView().easy)
  useEffect(() => {
    const f = () => setEasy(loadView().easy)
    window.addEventListener('geuryeobom:view', f)
    return () => window.removeEventListener('geuryeobom:view', f)
  }, [])
  return easy
}
