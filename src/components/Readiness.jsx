import { ChevronRight } from 'lucide-preact'
import { LEVEL, factorsLine, recColor, recoveryFlags, todayRecovery } from '../lib/readiness'

/** Кольцо recovery в цветах WHOOP. score = null — пустое кольцо с «—». */
export function Ring({ score, size = 44, stroke = 4 }) {
  const R = (size - stroke) / 2, C = 2 * Math.PI * R, c = size / 2
  const empty = score == null
  return (
    <svg class="vd-ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={c} cy={c} r={R} fill="none" stroke="var(--ring-track)" stroke-width={stroke} />
      {!empty && (
        <circle cx={c} cy={c} r={R} fill="none" stroke={LEVEL[recColor(score)].color} stroke-width={stroke} stroke-linecap="round"
          stroke-dasharray={`${(C * Math.max(2, score)) / 100} ${C}`} transform={`rotate(-90 ${c} ${c})`} />
      )}
      <text x={c} y={c} dy="0.35em" text-anchor="middle" class={`rn${empty ? ' is-empty' : ''}`}>{empty ? '—' : Math.round(score)}</text>
    </svg>
  )
}

export function WhoopRow({ whoop, today }) {
  const { data, state } = whoop
  const off = state === 'off'
  if (!off && !data) return null
  const r = todayRecovery(data, today)
  const title = off ? 'Подключить WHOOP' : r ? 'Восстановление WHOOP' : 'Ждём данные WHOOP'
  let sub
  if (off) sub = 'Восстановление, сон и нагрузка'
  else if (data.stale) sub = 'Показаны последние доступные данные'
  else if (!r) sub = 'Открой WHOOP, чтобы обновить данные'
  else sub = factorsLine(data, recoveryFlags(data))

  const aria = [title, r && `${r.score} процентов`, sub, 'Подробнее'].filter(Boolean).join('. ')
  return (
    <a class={`card vd${!off && !r ? ' is-muted' : ''}`} href={off ? '#/me' : '#/whoop'} aria-label={aria}>
      <Ring score={r?.score} />
      <span class="vd-text">
        <span class="vd-title">{title}</span>
        {sub && <span class="vd-sub">{sub}</span>}
      </span>
      <ChevronRight class="chev" size={18} strokeWidth={2.5} />
    </a>
  )
}
