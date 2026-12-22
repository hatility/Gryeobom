/**
 * 한 달에 한 번 ‘오늘의 한 줄’ 알림 (1.3.2). 서버 · 푸시 없이 이 기기에서만:
 * 켠 사람이 그려봄을 열었을 때 마지막 알림에서 30일이 지났으면 브라우저 알림 하나를 띄운다 (허락한 기기에서만).
 */
import { todayKst } from './store'
const ON = 'gb-remind', AT = 'gb-remind-at'
const DAY = 86400_000
export const remindOn = () => { try { return localStorage.getItem(ON) === '1' } catch { return false } }
export const canRemind = () => typeof Notification !== 'undefined'
/** 켜기: 허락을 묻고, 허락하면 저장. 돌려주는 값은 켜졌는지 */
export async function setRemind(on: boolean): Promise<boolean> {
  try {
    if (!on) { localStorage.removeItem(ON); return false }
    if (!canRemind()) return false
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (p !== 'granted') return false
    localStorage.setItem(ON, '1'); localStorage.setItem(AT, String(Date.now()))
    return true
  } catch { return false }
}
/** 1.3.2: 미래의 나에게 쓴 편지가 열리는 날 (기기 로컬 알림 · 한 편지에 한 번) */
export function remindLetters(graphs: { id: string; title: string; futureLetter?: { openAt: string } }[]) {
  try {
    if (!canRemind() || Notification.permission !== 'granted') return
    const done = new Set<string>(JSON.parse(localStorage.getItem('gb-letter-noted') || '[]'))
    const today = todayKst()
    for (const g of graphs) {
      if (!g.futureLetter || g.futureLetter.openAt.slice(0, 10) > today || done.has(g.id)) continue
      done.add(g.id)
      const n = new Notification('그려봄 · 편지가 열렸어요', { body: `${g.title || '나의 작은 인생 이야기'} 에 두었던 편지를 이제 읽을 수 있어요.`, icon: '/icons/icon-192.png' })
      n.onclick = () => { window.focus(); location.assign('/letters') }
    }
    localStorage.setItem('gb-letter-noted', JSON.stringify([...done]))
  } catch { /* 알림을 못 띄워도 괜찮아요 */ }
}
/** 앱을 열 때 한 번: 때가 되었으면 알림 */
export function remindTick() {
  try {
    if (!remindOn() || !canRemind() || Notification.permission !== 'granted') return
    const last = Number(localStorage.getItem(AT) || 0)
    if (Date.now() - last < 30 * DAY) return
    localStorage.setItem(AT, String(Date.now()))
    const n = new Notification('그려봄', { body: '한 달이 지났어요. 오늘의 한 줄을 남겨 볼까요?', icon: '/icons/icon-192.png' })
    n.onclick = () => { window.focus(); location.assign('/') }
  } catch { /* 알림을 못 띄워도 괜찮아요 */ }
}
