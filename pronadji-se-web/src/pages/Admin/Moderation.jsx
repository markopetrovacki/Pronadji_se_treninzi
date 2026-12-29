import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FormError } from '../../components/form/fields.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import styles from './Admin.module.css'

const TABS = [
  ['pending', 'na-cekanju', 'Na čekanju'],
  ['approved', 'odobreno', 'Odobreno'],
  ['rejected', 'odbijeno', 'Odbijeno'],
]

/** Izabrano stanje je u adresi (?stanje=odobreno), da radi i dugme „nazad“. */
export function useStatus() {
  const [params] = useSearchParams()
  return (TABS.find(([, param]) => param === params.get('stanje')) ?? TABS[0])[0]
}

export function StatusTabs({ status, waiting }) {
  return (
    <nav className={panel.tabs} aria-label="Stanje">
      {TABS.map(([value, param, label]) => (
        <Link key={value} to={`?stanje=${param}`} aria-current={value === status ? 'page' : undefined}>
          {label}{value === 'pending' && <span>{waiting}</span>}
        </Link>
      ))}
    </nav>
  )
}

export function Nothing({ children }) {
  return <div className={`${panel.card} ${panel.empty}`}><p>{children}</p></div>
}

/**
 * Dugmad za odluku. Odluka može i kasnije da se promeni, pa se uvek vidi samo ono što još nije izabrano.
 * labels: { approve, reject }
 */
export function Decision({ status, labels, onDecide, children }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const decide = async (approve) => {
    setBusy(true)
    setError('')
    try {
      await onDecide(approve)
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }
  return (
    <>
      <FormError>{error}</FormError>
      <div className={styles.decision}>
        {status !== 'approved' && <button type="button" className="button button-green" disabled={busy} onClick={() => decide(true)}>{labels.approve}</button>}
        {status !== 'rejected' && <button type="button" className={`button ${styles.reject}`} disabled={busy} onClick={() => decide(false)}>{labels.reject}</button>}
        {children}
      </div>
    </>
  )
}
