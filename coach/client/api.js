import { useEffect, useState } from 'preact/hooks'
import { deviceKey } from '../../src/lib/whoop'

const EVT = 'sporty:whoop'
const COACH_EVT = 'sporty:coach'
const COACH_CACHE = (a) => `sporty.coach.${a}`

export async function coachFeedback(athlete, body) {
  await fetch(`/api/coach/feedback?athlete=${athlete}`, {
    method: 'POST', headers: { 'x-sporty-device': deviceKey() || '', 'content-type': 'application/json' }, body: JSON.stringify(body),
  }).catch(() => null)
  dispatchEvent(new Event(COACH_EVT))
}

/** Решение тренера на сегодня: { status: 'ok'|'none'|'error'|..., running, decision, feedback, recovery, costUsd } | null */
export function useCoach(athlete) {
  // undefined — ещё грузим (не рисуем правила раньше тренера), null — сервер ответил ошибкой.
  // Без сети держим последний ответ из кэша. stalled — тренер «думает» дольше 5 мин: показываем правила.
  const fromCache = (a) => { try { const v = JSON.parse(localStorage.getItem(COACH_CACHE(a)) || 'null'); return v ? { ...v, athlete: a } : undefined } catch { return undefined } }
  const [st, setSt] = useState(() => fromCache(athlete))
  useEffect(() => {
    let alive = true, timer = null, polls = 0
    setSt(fromCache(athlete))
    const load = async () => {
      clearTimeout(timer)
      const r = await fetch(`/api/coach/today?athlete=${athlete}`, { headers: { 'x-sporty-device': deviceKey() || '' }, cache: 'no-store' }).catch(() => null)
      if (!alive) return
      if (!r) { setSt((p) => (p === undefined ? null : p)); return } // нет сети — остаёмся на кэше, без кэша — правила
      if (!r.ok) { setSt(null); return }
      const j = await r.json().catch(() => null)
      if (!alive || !j) return
      const waiting = j.running || j.status === 'none'
      if (waiting && polls >= 20) { setSt({ ...j, athlete, stalled: true }); return }
      setSt({ ...j, athlete })
      try { localStorage.setItem(COACH_CACHE(athlete), JSON.stringify(j)) } catch { /* приватный режим */ }
      if (waiting) { polls++; timer = setTimeout(load, 15_000) }
    }
    load()
    const again = () => { polls = 0; load() }
    const vis = () => { if (!document.hidden) again() }
    document.addEventListener('visibilitychange', vis)
    addEventListener(COACH_EVT, load)
    addEventListener(EVT, again)
    return () => { alive = false; clearTimeout(timer); document.removeEventListener('visibilitychange', vis); removeEventListener(COACH_EVT, load); removeEventListener(EVT, again) }
  }, [athlete])
  if (st && st.athlete !== athlete) return undefined // другой атлет: ждём его ответ
  // кэш вчерашнего дня не показываем
  return st && st.date !== new Date().toLocaleDateString('en-CA') ? { ...st, status: 'none', decision: null, at: null } : st
}
