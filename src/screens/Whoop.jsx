import { ChevronLeft } from 'lucide-preact'
import { DAY_SHORT, dayIndex, iso } from '../lib/plan'
import { LEVEL, recColor, recoveryFlags, todayRecovery } from '../lib/readiness'
import { Ring } from '../components/Readiness'

const ORD = ['', 'Первый', 'Второй', 'Третий', 'Четвёртый', 'Пятый', 'Шестой', 'Седьмой']
const fmtH = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` }

// Серия по истории recovery (новые сначала): «Третий день подряд не зелёный»
function streakNote(hist) {
  if (!hist?.length) return null
  const green = (s) => recColor(s) === 'green'
  const g0 = green(hist[0].score)
  let n = 1
  while (n < hist.length && green(hist[n].score) === g0) n++
  if (n >= 2) return `${ORD[Math.min(n, 7)]} день подряд ${g0 ? 'зелёный' : 'не зелёный'}`
  if (g0 && hist.length > 1) return 'Первый зелёный день после спада'
  return null
}

function Trend({ hist, today }) {
  const days = (hist || []).slice(0, 7).reverse()
  if (days.length < 3) return null
  const label = days.map((d) => `${DAY_SHORT[dayIndex(iso(new Date(d.at)))]} ${d.score}`).join(', ')
  return (
    <div class="trend" role="img" aria-label={`Восстановление за ${days.length} дней: ${label}`}>
      {days.map((d) => {
        const date = iso(new Date(d.at))
        const c = recColor(d.score)
        return (
          <div class={`tr${date === today ? ' is-today' : ''}`} key={d.at}>
            <span class="tr-n num">{d.score}</span>
            <span class="tr-plot"><span class={`tr-bar bar-${c[0]}`} style={{ height: `${Math.max(4, d.score) * 0.56}px` }} /></span>
            <span class="tr-d">{DAY_SHORT[dayIndex(date)]}</span>
          </div>
        )
      })}
    </div>
  )
}

function Stats({ data, flags }) {
  const r = data.recovery || {}, b = data.baseline || {}, s = data.sleep
  const warn = new Set(flags.map((f) => f.key))
  const items = [
    ['HRV', r.hrv ? Math.round(r.hrv) : '—', b.days >= 4 && b.hrv ? `норма ${Math.round(b.hrv)}` : 'мс', warn.has('hrv')],
    ['Пульс покоя', r.rhr ?? '—', b.days >= 4 && b.rhr ? `норма ${Math.round(b.rhr)}` : 'уд/мин', warn.has('rhr')],
    ['Сон', s?.hours != null ? fmtH(s.hours) : '—', s?.needHours ? `из ${fmtH(s.needHours)}` : null, warn.has('sleep')],
    ['Strain вчера', data.strain?.yesterday ?? '—', data.strain?.today != null ? `сегодня ${data.strain.today}` : null, warn.has('strain')],
  ]
  return (
    <div class="cd-stats">
      {items.map(([l, v, sub, w]) => (
        <div class="cd-stat" key={l}>
          <span class="cd-stat-l">{l}</span>
          <span class={`cd-stat-v num${w ? ' is-warn' : ''}`}>{v}</span>
          {sub && <span class="cd-stat-s">{sub}</span>}
        </div>
      ))}
    </div>
  )
}

export function RecoveryCard({ data, todayDate, flags }) {
  const r = data.recovery
  const hist = data.history
  const note = r && streakNote(hist)
  return (
    <div class="card cd-rec">
      <div class="cd-rec-top">
        <Ring score={r?.score} size={64} stroke={6} />
        <div>
          <div class="cd-rec-label">Восстановление</div>
          <div class="cd-rec-val">{r ? LEVEL[recColor(r.score)].label : 'Ждём данные за сегодня'}</div>
          {note && <div class="cd-rec-note">{note}</div>}
        </div>
      </div>
      <Trend hist={hist} today={todayDate} />
      <Stats data={data} flags={flags} />
    </div>
  )
}

export function Whoop({ whoop, todayDate }) {
  const { data, state } = whoop
  const recovery = todayRecovery(data, todayDate)
  const flags = recovery ? recoveryFlags(data) : []
  return (
    <main>
      <div class="nav">
        <a class="back" href="#/"><ChevronLeft size={26} strokeWidth={2.25} />Сегодня</a>
      </div>
      <div class="cd-head">
        <h1 class="cd-title" tabindex="-1">WHOOP</h1>
        {data?.stale && <p class="cd-meta">Показаны последние доступные данные</p>}
      </div>
      {data ? (
        <RecoveryCard data={{ ...data, recovery }} todayDate={todayDate} flags={flags} />
      ) : (
        <p class="cd-lead">
          {state === 'off' ? <a class="link" href="#/me">Подключить WHOOP в профиле</a>
            : state === 'loading' ? 'Загружаем данные WHOOP…' : 'Данные WHOOP пока недоступны'}
        </p>
      )}
      {flags.length > 0 && (
        <div class="card list rs" style="margin-top:12px">
          {flags.map((f) => <div class="cell" key={f.key}>{f.text}</div>)}
        </div>
      )}
    </main>
  )
}
