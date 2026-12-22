import { useMemo } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate as useRouterNavigate, type NavigateFunction, type NavigateOptions, type To } from 'react-router'

/**
 * 코드로 화면을 옮길 때도(저장 뒤 · 로그인 뒤 · 모임 만든 뒤) 링크를 눌렀을 때와 같은 전환 효과.
 * 뒤로 가기(숫자) · 전환을 못 하는 브라우저 · 움직임 줄이기 · 조용한 시간에는 그냥 옮긴다.
 */
type VT = { finished?: Promise<void>; ready?: Promise<void>; updateCallbackDone?: Promise<void> }
/** 1.4.1: 화면 전환 효과 한 곳에서. 움직임 줄이기 · 조용한 시간 · 지원 안 하는 브라우저면 그냥 바꾸고 null. 전환이 끝나기 전에 다음 전환이 시작되면 약속들이 AbortError 로 거부되는데, 그게 콘솔 오류로 남지 않게 받아 둔다. */
export function withTransition(update: () => void): VT | null {
  const d = document as Document & { startViewTransition?: (cb: () => void) => VT }
  const still = !d.startViewTransition || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) || !!document.documentElement.dataset.quiet
  if (still) { update(); return null }
  const t = d.startViewTransition!(update)
  for (const p of [t.finished, t.ready, t.updateCallbackDone]) p?.catch(() => {})
  return t
}
export function useNavigate(): NavigateFunction {
  const nav = useRouterNavigate()
  return useMemo<NavigateFunction>(() => {
    const go = ((to: To | number, opts?: NavigateOptions) => {
      if (typeof to === 'number') return nav(to)
      withTransition(() => flushSync(() => nav(to, opts)))
    }) as NavigateFunction
    return go
  }, [nav])
}
