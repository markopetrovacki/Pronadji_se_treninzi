import { useState } from 'react'
import { FormError } from '../../components/form/fields.jsx'
import { DAY_SHORT } from '../../dates.js'
import panel from './Panel.module.css'
import styles from './TrainerProfile.module.css'

const MAX_ROWS = 21
let lastKey = 0
const toRow = (item) => ({
  key: ++lastKey, weekday: item.weekday, from: item.starts_at.slice(0, 5), to: item.ends_at.slice(0, 5),
})

/** Dan i vreme rada. Isti dan može da ima više delova, na primer pre i posle podne. */
export default function WorkingHours({ hours, onSave }) {
  const [rows, setRows] = useState(() => hours.map(toRow))
  const [state, setState] = useState('') // '' | 'busy' | 'saved'
  const [error, setError] = useState('')

  const change = (next) => {
    setRows(next)
    setState('')
    setError('')
  }
  const update = (key, changes) => change(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)))
  const add = () => {
    const last = rows.at(-1)
    change([...rows, {
      key: ++lastKey, weekday: last ? (last.weekday % 7) + 1 : 1, from: last?.from ?? '08:00', to: last?.to ?? '16:00',
    }])
  }
  const save = async () => {
    if (rows.some((row) => !row.from || !row.to || row.to <= row.from)) {
      setError('Kraj mora biti posle početka.')
      return
    }
    setState('busy')
    setError('')
    try {
      await onSave(rows.map((row) => ({ weekday: row.weekday, starts_at: row.from, ends_at: row.to })))
      setState('saved')
    } catch (problem) {
      setError(problem.message)
      setState('')
    }
  }

  return (
    <section className={panel.card}>
      <h2>Radno vreme</h2>
      <p className={styles.muted}>Vidi se na tvom profilu. Dan bez vremena je neradan.</p>
      <ul className={styles.hours}>
        {rows.map((row) => {
          const day = DAY_SHORT[row.weekday - 1]
          return (
            <li key={row.key}>
              <select aria-label="Dan" value={row.weekday} onChange={(event) => update(row.key, { weekday: Number(event.target.value) })}>
                {DAY_SHORT.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
              </select>
              <input type="time" aria-label={`${day}: od`} value={row.from} onChange={(event) => update(row.key, { from: event.target.value })} />
              <span aria-hidden="true">–</span>
              <input type="time" aria-label={`${day}: do`} value={row.to} onChange={(event) => update(row.key, { to: event.target.value })} />
              <button type="button" aria-label={`Ukloni: ${day} ${row.from}`} onClick={() => change(rows.filter((item) => item !== row))}>×</button>
            </li>
          )
        })}
      </ul>
      {rows.length < MAX_ROWS && <button type="button" className={panel.link} onClick={add}>+ Dodaj vreme</button>}
      <FormError>{error}</FormError>
      <button type="button" className={`button button-purple ${styles.wide}`} disabled={state === 'busy'} onClick={save}>
        {state === 'busy' ? 'Sačekaj...' : state === 'saved' ? 'Sačuvano' : 'Sačuvaj radno vreme'}
      </button>
    </section>
  )
}
