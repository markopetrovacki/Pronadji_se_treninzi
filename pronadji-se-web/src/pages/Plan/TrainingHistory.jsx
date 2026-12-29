import { useState } from 'react'
import { Link } from 'react-router'
import { FilterSelect } from '../../components/filters.jsx'
import { addDays, shortDay, today } from '../../dates.js'
import { getHistory } from '../../planApi.js'
import { STATUSES, TYPES, describe, duration, isDone } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { useLogPage } from '../Workout/logPage.js'
import PlanSection from './PlanSection.jsx'
import styles from './TrainingHistory.module.css'

const PAGE = 10
const PERIODS = [['30', 'Poslednjih 30 dana'], ['90', 'Poslednja 3 meseca'], ['365', 'Poslednja godina'], ['izbor', 'Izaberi datume']]
const STATUS_OPTIONS = ['done', 'partial', 'missed', 'in_progress'].map((status) => [status, STATUSES[status]])
const START = { period: '', first: '', last: '', type: '', status: '' }

/** „Istorija treninga“: svi prošli treninzi, sa filterima. */
export default function TrainingHistory({ version, id }) {
  const [filters, setFilters] = useState(START)
  const [limit, setLimit] = useState(PAGE)
  const logPage = useLogPage()
  const { period, first, last, type, status } = filters
  const params = {
    first: period === 'izbor' ? first : period && addDays(today(), 1 - Number(period)),
    last: period === 'izbor' ? last : '',
    type, status, limit,
  }
  const { data, error } = useLoad(() => getHistory(params), `${JSON.stringify(params)}-${version}`)
  const change = (changes) => {
    setFilters({ ...filters, ...changes })
    setLimit(PAGE)
  }
  const filtered = Object.values(filters).some(Boolean)

  return (
    <PlanSection id={id} title="Istorija treninga" text="Svi tvoji prethodni treninzi na jednom mestu.">
      <div className="container">
        <div className={styles.filters}>
          <FilterSelect label="Period" all="Sve vreme" options={PERIODS} value={period} onChange={(value) => change({ period: value })} />
          {period === 'izbor' && (
            <>
              <label className={styles.date}>Od<input type="date" max={last || today()} value={first} onChange={(event) => change({ first: event.target.value })} /></label>
              <label className={styles.date}>Do<input type="date" min={first} max={today()} value={last} onChange={(event) => change({ last: event.target.value })} /></label>
            </>
          )}
          <FilterSelect label="Tip" all="Svi tipovi" options={Object.entries(TYPES)} value={type} onChange={(value) => change({ type: value })} />
          <FilterSelect label="Status" all="Svi statusi" options={STATUS_OPTIONS} value={status} onChange={(value) => change({ status: value })} />
          {data?.total > 0 && <p aria-live="polite">Prikazano {data.items.length} od {data.total} treninga</p>}
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {data?.total === 0 && (
          <div className={styles.nothing}>
            <p>{filtered ? 'Nema treninga za izabrane filtere.' : 'Kada završiš prvi trening, pojaviće se ovde.'}</p>
            {filtered && <button type="button" className="button button-outline" onClick={() => change(START)}>Prikaži sve</button>}
          </div>
        )}
        {data?.total > 0 && (
          <div className={styles.table}>
            <div className={styles.header} aria-hidden="true"><span>Trening</span><span>Datum</span><span>Trajanje</span><span>Vežbe</span><span>Status</span></div>
            <ul>
              {data.items.map((item) => (
                <li key={item.id}>
                  <Link to={logPage(item)}>
                    <span className={styles.name}><strong>{item.name}</strong><small>{describe({ type: item.type, place: item.place }).join(' · ')}</small></span>
                    <span>{shortDay(item.scheduled_on)}{item.scheduled_on.slice(0, 4)}.</span>
                    <span className={styles.minutes}>{isDone(item) && item.duration_min ? duration(item.duration_min) : '—'}</span>
                    <span className={styles.count}><i>Vežbe: </i>{item.status === 'partial' ? `${item.exercises_done} od ${item.exercises}` : item.exercises}</span>
                    <span><b className={styles[item.status]}>{STATUSES[item.status]}</b></span>
                    <span className={styles.details}>Detalji →</span>
                  </Link>
                </li>
              ))}
            </ul>
            {data.items.length < data.total && (
              <button type="button" className={styles.more} onClick={() => setLimit(limit + PAGE)}>Učitaj još treninga</button>
            )}
          </div>
        )}
      </div>
    </PlanSection>
  )
}
