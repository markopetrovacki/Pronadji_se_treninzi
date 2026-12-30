import { useState } from 'react'
import { Link } from 'react-router'
import { activeGoal, digitsOf, directionOf, latestOf, rateChange, unitOf } from '../../body.js'
import Icon from '../../components/Icon.jsx'
import { formatChange, formatDate, formatNumber, monthsAgo } from '../../format.js'
import { PAGE_SIZE, getMeasurements } from '../../profileApi.js'
import { Empty } from '../Profile/BodyData.jsx'
import Loading from '../Profile/Loading.jsx'
import MeasurementModal from '../Profile/MeasurementModal.jsx'
import { useProfile } from '../Profile/useProfile.js'
import TrendChart from './TrendChart.jsx'
import styles from './History.module.css'

const COLUMNS = [
  ['weight_kg', 'Telesna masa'],
  ['bmi', 'BMI'],
  ['body_fat_pct', 'Masti'],
  ['muscle_mass_kg', 'Mišićna masa'],
  ['waist_cm', 'Obim struka'],
  ['hips_cm', 'Obim kukova'],
]
const AUTHORS = [['all', 'Svi unosi'], ['me', 'Unosim ja'], ['trainer', 'Trener']]
const PERIODS = [[3, '3 meseca'], [6, '6 meseci'], [0, 'Sve']]

const withUnit = (field, value) =>
  `${formatNumber(value, digitsOf(field))}${field === 'bmi' ? '' : ` ${unitOf(field)}`}`

export default function History() {
  const { data, error, reload } = useProfile()
  const [older, setOlder] = useState([])
  const [open, setOpen] = useState(null) // null | 'new' | merenje koje se menja

  if (!data) return <Loading error={error} onRetry={reload} />

  const measurements = [...data.measurements, ...older]
  const rate = (field, change) => {
    const direction = directionOf(field, data.profile.goal, activeGoal(data.goals, 'weight_kg'))
    return styles[rateChange(field, change, direction)]
  }
  const saved = async () => {
    setOlder([])
    await reload()
    setOpen(null)
  }

  return (
    <>
      <title>Istorija merenja | Pronađi se</title>
      <div className={`container ${styles.head}`}>
        <Link to="/moj-profil#telesni-podaci" className={styles.back}>
          <span aria-hidden="true">←</span> Nazad na profil
        </Link>
        <div className={styles.titleRow}>
          <div>
            <h1>Istorija telesnih podataka</h1>
            <p>
              Sva tvoja merenja na jednom mestu: šta je uneto, kada, i ko je uneo podatke – ti ili
              tvoj personalni trener.
            </p>
          </div>
          <button type="button" className={styles.add} onClick={() => setOpen('new')}>
            <Icon name="plus-beli" />
            Unesi nova merenja
          </button>
        </div>
      </div>

      <div className={styles.content}>
        <div className="container">
          {measurements.length ? (
            <>
              <Summary measurements={measurements} rate={rate} />
              <TrendChart measurements={measurements} />
              <Table
                measurements={measurements}
                rate={rate}
                onOpen={setOpen}
                onMore={async () => {
                  const next = await getMeasurements(measurements.length)
                  setOlder([...older, ...next])
                  return next.length === PAGE_SIZE
                }}
              />
            </>
          ) : (
            <Empty onMeasure={() => setOpen('new')} />
          )}
        </div>
      </div>

      {open && (
        <MeasurementModal
          data={data}
          measurement={open === 'new' ? undefined : open}
          onClose={() => setOpen(null)}
          onSaved={saved}
        />
      )}
    </>
  )
}

/** Promena od prvog do poslednjeg merenja. */
function Summary({ measurements, rate }) {
  const items = [['weight_kg', 'Telesna masa'], ['body_fat_pct', 'Telesne masti'], ['muscle_mass_kg', 'Mišićna masa']]
  return (
    <ul className={styles.summary}>
      <li>
        <p>Ukupno merenja</p>
        <strong>{measurements.length}</strong>
        <span>od {formatDate(measurements.at(-1).measured_on)}</span>
      </li>
      {items.map(([field, label]) => {
        const last = latestOf(measurements, field)
        const first = latestOf(measurements.toReversed(), field)
        const compared = last?.previous
        const change = compared ? last.value - first.value : 0
        return (
          <li key={field}>
            <p>{label}</p>
            <strong className={compared ? rate(field, change) : undefined}>
              {compared ? `${formatChange(change, 1)} ${unitOf(field)}` : last ? withUnit(field, last.value) : '–'}
            </strong>
            <span>
              {compared
                ? `${formatNumber(first.value, 1)} → ${withUnit(field, last.value)}`
                : last ? 'početno merenje' : 'nije uneto'}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function Table({ measurements, rate, onOpen, onMore }) {
  const [author, setAuthor] = useState('all')
  const [months, setMonths] = useState(0)
  const [hasMore, setHasMore] = useState(measurements.length === PAGE_SIZE)
  const [error, setError] = useState('')

  const from = months ? monthsAgo(months) : ''
  const rows = measurements.filter((m) =>
    m.measured_on >= from && (author === 'all' || m.by_trainer === (author === 'trainer')))

  const loadMore = async () => {
    setError('')
    try {
      setHasMore(await onMore())
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <>
      <div className={styles.filters}>
        <Filter label="Ko je uneo:" options={AUTHORS} value={author} onChange={setAuthor} />
        <Filter label="Period:" options={PERIODS} value={months} onChange={setMonths} />
        <p role="status">Prikazano merenja: {rows.length}</p>
      </div>

      <div className={styles.tableCard}>
        {rows.length ? (
          <table>
            <thead>
              <tr>
                <th>Datum</th>
                <th>Ko je uneo</th>
                {COLUMNS.map(([field, label]) => <th key={field}>{label}</th>)}
                <th><span className={styles.hidden}>Akcije</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <Row
                  key={m.id}
                  measurement={m}
                  // Poredi se sa starijim merenjima, i kada ih filter ne prikazuje
                  older={measurements.slice(measurements.indexOf(m) + 1)}
                  rate={rate}
                  onOpen={() => onOpen(m)}
                />
              ))}
            </tbody>
          </table>
        ) : (
          <p className={styles.nothing}>Nema merenja za izabrani filter.</p>
        )}
        <div className={styles.bottom}>
          <p>Ljubičasta oznaka = unos personalnog trenera · Crvena oznaka = tvoj unos</p>
          {hasMore && <button type="button" onClick={loadMore}>Učitaj starija merenja ›</button>}
          {error && <p role="alert">{error}</p>}
        </div>
      </div>
    </>
  )
}

function Filter({ label, options, value, onChange }) {
  return (
    <div className={styles.filter} role="group" aria-label={label}>
      <span>{label}</span>
      {options.map(([option, text]) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>
          {text}
        </button>
      ))}
    </div>
  )
}

function Row({ measurement: m, older, rate, onOpen }) {
  const name = m.by_trainer ? (m.entered_by_name ?? 'Bivši trener') : `Ja (${m.entered_by_name})`
  const initials = (m.entered_by_name ?? '?').split(' ').map((word) => word[0]).slice(0, 2).join('')
  const role = [
    m.by_trainer ? 'Personalni trener' : 'Unosim ja',
    m.source === 'scale' && 'sastav tela',
    !older.length && 'početno merenje',
  ].filter(Boolean).join(' · ')

  return (
    <tr className={m.by_trainer ? styles.byTrainer : undefined}>
      <td className={styles.date}>
        <strong>{formatDate(m.measured_on)}</strong>
        {m.edited_on && <small>Izmenjeno {formatDate(m.edited_on, { year: false })}</small>}
      </td>
      <td className={styles.author}>
        <div>
          <span className={styles.avatar} aria-hidden="true">{initials.toUpperCase()}</span>
          <p>{name}<small>{role}</small></p>
        </div>
      </td>
      {COLUMNS.map(([field, label]) => {
        const previous = latestOf(older, field)
        const change = previous && m[field] !== null ? m[field] - previous.value : null
        return (
          <td key={field} data-label={label} className={m[field] === null ? styles.none : undefined}>
            <strong>{m[field] === null ? '–' : withUnit(field, m[field])}</strong>
            {change !== null && (
              <small className={rate(field, change)}>{formatChange(change, digitsOf(field))}</small>
            )}
          </td>
        )
      })}
      <td className={styles.details}>
        <button type="button" onClick={onOpen} aria-label={`Detalji za ${formatDate(m.measured_on)}`}>
          Detalji ›
        </button>
      </td>
    </tr>
  )
}
