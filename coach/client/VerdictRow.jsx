import { ChevronRight, LoaderCircle } from 'lucide-preact'
import { factorsLine, recColor } from '../../src/lib/readiness'
import { Ring } from '../../src/components/Readiness'

const LEVEL_WORD = { green: 'зелёная', yellow: 'жёлтая', red: 'красная' }

/**
 * Вердикт дня: одна строка над списком тренировок — кольцо, решение тренера, главный фактор.
 * Подробности — на экране #/coach/<date>.
 */
export function VerdictRow({ st, date }) {
  const { mode, data, dec, flags, coach } = st
  if (mode === 'none') return null
  const score = data?.recovery?.score ?? null
  const fresh = mode !== 'waiting' && mode !== 'off'

  let title, sub, href = `#/coach/${date}`, trailing = 'chev', muted = false
  if (mode === 'off') {
    title = 'Подключи WHOOP'
    sub = 'Тренер подстроит план под твоё восстановление'
    href = '#/me'
  } else if (mode === 'waiting') {
    title = 'Ждём данные WHOOP'
    sub = 'Открой WHOOP, чтобы он досчитал сон'
    href = null; trailing = null; muted = true
  } else if (mode === 'thinking') {
    title = 'Тренер смотрит данные'
    sub = factorsLine(data, flags) || 'Обычно около минуты'
    href = null; trailing = 'spin'
  } else if (mode === 'reverted') {
    title = 'По плану, без правок тренера'
    sub = 'Совет тренера отключён'
  } else if (mode === 'rules') {
    title = dec?.headline || 'Тренируйся по плану'
    sub = data?.stale ? 'Нет связи с WHOOP — цифры могут быть вчерашние' : coach?.enabled ? 'Тренер не ответил — правки по базовым правилам' : factorsLine(data, flags)
  } else {
    title = dec.headline
    sub = factorsLine(data, flags)
  }

  const aria = [
    fresh && score != null && `Восстановление ${Math.round(score)} процентов, ${LEVEL_WORD[recColor(score)]} зона`,
    title, sub, href && 'Подробнее',
  ].filter(Boolean).join('. ')

  const body = (
    <>
      <Ring score={fresh ? score : null} />
      <span class="vd-text">
        <span class="vd-title">{title}</span>
        {sub && <span class="vd-sub">{sub}</span>}
      </span>
      {trailing === 'chev' && <ChevronRight class="chev" size={18} strokeWidth={2.5} />}
      {trailing === 'spin' && <LoaderCircle class="vd-spin" size={18} strokeWidth={2.25} />}
    </>
  )
  const cls = `card vd${muted ? ' is-muted' : ''}`
  return href
    ? <a class={cls} href={href} aria-label={aria}>{body}</a>
    : <div class={cls} role="status" aria-label={aria} aria-busy={mode === 'thinking'}>{body}</div>
}
