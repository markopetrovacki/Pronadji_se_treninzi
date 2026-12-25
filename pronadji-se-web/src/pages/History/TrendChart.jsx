import { useState } from 'react'
import { GIRTHS, digitsOf, unitOf } from '../../body.js'
import { formatDate, formatNumber } from '../../format.js'
import styles from './TrendChart.module.css'

const TABS = [
  { field: 'weight_kg', label: 'Telesna masa' },
  { field: 'body_fat_pct', label: 'Telesne masti' },
  { field: 'muscle_mass_kg', label: 'Mišićna masa' },
]

/** Linija kroz vreme. Tačke su na jednakom razmaku, a datum i vrednost pišu ispod svake. */
export default function TrendChart({ measurements }) {
  const [field, setField] = useState('weight_kg')
  const girth = GIRTHS.find((item) => item.field === field)
  const label = girth?.label ?? TABS.find((tab) => tab.field === field).label
  const unit = unitOf(field)
  const points = measurements.filter((m) => m[field] !== null).toReversed()

  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <div>
          <h2>Trend kroz vreme</h2>
          <p>{label} ({unit}) · ukupno merenja: {points.length}</p>
        </div>
        <div className={styles.tabs}>
          {TABS.map((tab) => (
            <button key={tab.field} type="button" aria-pressed={field === tab.field} onClick={() => setField(tab.field)}>
              {tab.label}
            </button>
          ))}
          <select
            aria-label="Obimi"
            value={girth ? field : ''}
            className={girth ? styles.selected : undefined}
            onChange={(event) => setField(event.target.value)}
          >
            <option value="" disabled>Obimi</option>
            {GIRTHS.map((item) => <option key={item.field} value={item.field}>{item.label}</option>)}
          </select>
        </div>
      </div>
      {points.length > 1 ? (
        <Line points={points} field={field} unit={unit} />
      ) : (
        <p className={styles.empty}>
          {points.length ? 'Posle još jednog merenja ovde će se videti linija napretka.' : 'Za ovaj podatak još nema merenja.'}
        </p>
      )}
    </div>
  )
}

function Line({ points, field, unit }) {
  const values = points.map((point) => point[field])
  const min = Math.min(...values)
  const max = Math.max(...values)
  // Najmanji raspon, da promena od 0,2 kg ne izgleda kao veliki skok
  const range = Math.max(max - min, unit === '%' ? 2 : 4)
  const middle = (min + max) / 2
  const x = (index) => ((index + 0.5) / points.length) * 100
  const y = (value) => 50 - ((value - middle) / range) * 76
  const text = (point) => `${formatNumber(point[field], digitsOf(field))} ${unit}`

  return (
    <div className={styles.scroll} tabIndex={0} role="group" aria-label="Grafikon">
      <div className={styles.chart} style={{ '--count': points.length }}>
        <div className={styles.plot}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points.map((point, index) => `${x(index)},${y(point[field])}`).join(' ')} />
          </svg>
          {points.map((point, index) => (
            <span
              key={point.id}
              className={index === points.length - 1 ? styles.last : undefined}
              style={{ left: `${x(index)}%`, top: `${y(point[field])}%` }}
              title={`${formatDate(point.measured_on)}: ${text(point)}`}
            />
          ))}
        </div>
        <ol>
          {points.map((point, index) => {
            const newYear = index === 0 || point.measured_on.slice(0, 4) !== points[index - 1].measured_on.slice(0, 4)
            return (
              <li key={point.id}>
                <strong>{formatDate(point.measured_on, { year: newYear })}</strong>
                {text(point)}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
