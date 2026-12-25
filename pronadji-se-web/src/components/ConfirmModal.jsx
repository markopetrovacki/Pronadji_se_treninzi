import { useState } from 'react'
import { FormError } from './form/fields.jsx'
import Modal from './Modal.jsx'
import styles from './ConfirmModal.module.css'

/** Pitanje u prozoru, za odluke koje utiču i na drugu osobu. */
export default function ConfirmModal({ title, text, confirm, cancel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={title} small onClose={onClose}>
      <p className={styles.text}>{text}</p>
      <FormError>{error}</FormError>
      <div className={styles.actions}>
        <button type="button" className="button button-outline" onClick={onClose}>{cancel}</button>
        <button type="button" className="button button-coral" disabled={busy} onClick={run}>
          {busy ? 'Sačekaj...' : confirm}
        </button>
      </div>
    </Modal>
  )
}
