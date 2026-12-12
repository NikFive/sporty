import { iso } from './plan'

export const LEVEL = {
  green: { label: 'Зелёное', color: 'var(--rec-green)' },
  yellow: { label: 'Жёлтое', color: 'var(--rec-yellow)' },
  red: { label: 'Красное', color: 'var(--rec-red)' },
}

export const recColor = (score) => (score >= 67 ? 'green' : score >= 34 ? 'yellow' : 'red')

// Утром WHOOP может ещё возвращать вчерашнее восстановление.
export function todayRecovery(data, today) {
  const r = data?.recovery
  return r?.at && iso(new Date(r.at)) === today && r.score != null ? r : null
}

// Только подсветка показателей WHOOP. Данные не участвуют в расчёте плана.
export function recoveryFlags(w) {
  const r = w?.recovery
  if (r?.score == null) return []
  const flags = []
  const b = w.baseline || {}
  if (r.hrv && b.hrv && b.days >= 4) {
    const k = r.hrv / b.hrv
    if (k < 0.85) flags.push({ key: 'hrv', text: `HRV ${Math.round(r.hrv)} мс — на ${Math.round((1 - k) * 100)}% ниже твоей нормы` })
  }
  if (r.rhr && b.rhr && b.days >= 4 && r.rhr - b.rhr >= 5)
    flags.push({ key: 'rhr', text: `пульс покоя ${r.rhr} — на ${Math.round(r.rhr - b.rhr)} выше обычного` })
  const s = w.sleep
  if (s?.hours != null && (s.hours < 6 || (s.needHours && s.hours / s.needHours < 0.7)))
    flags.push({ key: 'sleep', text: `сон ${fmtH(s.hours)}${s.needHours ? ` из ${fmtH(s.needHours)} нужных` : ''}` })
  if (w.strain?.yesterday >= 17) flags.push({ key: 'strain', text: `вчера strain ${w.strain.yesterday}` })
  return flags
}

export const fmtH = (h) => {
  const m = Math.round(h * 60)
  return `${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ''}`
}

export function factorsLine(data, flags) {
  const fmt = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` }
  const r = data?.recovery, b = data?.baseline || {}, s = data?.sleep
  const has = new Set(flags.map((f) => f.key))
  const sleep = s?.hours != null ? `Сон ${fmt(s.hours)}${s.needHours ? ` из ${fmt(s.needHours)}` : ''}` : null
  const hrvPct = r?.hrv && b.hrv && b.days >= 4 ? Math.round((r.hrv / b.hrv - 1) * 100) : null
  const parts = []
  if (has.has('sleep') && sleep) parts.push(sleep)
  if (has.has('hrv') && hrvPct != null) parts.push(`HRV ${hrvPct > 0 ? '+' : ''}${hrvPct}%`)
  if (has.has('rhr') && r?.rhr && b.rhr) parts.push(`пульс +${Math.round(r.rhr - b.rhr)}`)
  if (has.has('strain') && data?.strain?.yesterday) parts.push(`strain вчера ${data.strain.yesterday}`)
  if (parts.length < 2 && !has.has('hrv') && r?.hrv) parts.push(hrvPct != null ? 'HRV в норме' : `HRV ${Math.round(r.hrv)}`)
  if (parts.length < 2 && !has.has('sleep') && sleep) parts.push(sleep.replace('Сон', 'сон'))
  const out = parts.slice(0, 2).join(' · ')
  return out.charAt(0).toUpperCase() + out.slice(1)
}
