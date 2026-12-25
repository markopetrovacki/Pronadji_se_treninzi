import { useState } from 'react'
import styles from './ConfirmButton.module.css'

/** Dugme za brisanje i slično: prvo pita, pa tek onda izvršava. */
export default function ConfirmButton({ question, confirm = 'Obriši', onConfirm, className, children }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
      setAsking(false)
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }

  if (!asking) {
    return (
      <button type="button" className={className ?? styles.button} onClick={() => setAsking(true)}>
        {children}
      </button>
    )
  }
  return (
    <p className={styles.confirm} role="alert">
      {error || question}
      <button type="button" className={styles.button} disabled={busy} onClick={run}>{confirm}</button>
      <button type="button" disabled={busy} onClick={() => { setAsking(false); setError('') }}>Ne</button>
    </p>
  )
}
