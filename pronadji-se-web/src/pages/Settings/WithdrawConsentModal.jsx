import { useState } from 'react'
import { FormError } from '../../components/form/fields.jsx'
import Modal from '../../components/Modal.jsx'
import { withdrawBodyConsent } from '../../profileApi.js'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './Settings.module.css'

export default function WithdrawConsentModal({ onClose, onSaved }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const withdraw = async () => {
    setBusy(true)
    setError('')
    try {
      await withdrawBodyConsent()
      await onSaved()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }
  return (
    <Modal title="Povuci saglasnost?" text="Nalog ostaje, ali više ne čuvamo tvoje telesne podatke. Saglasnost možeš ponovo da daš kad god želiš." small onClose={onClose}>
      <ul className={styles.consequences}>
        <li>Trajno brišemo visinu, masu, masti, mišiće, obime, povrede, telesne ciljeve i istoriju merenja</li>
        <li>Trener više ne vidi tvoja merenja</li>
        <li>Planovi i odrađeni treninzi ostaju</li>
      </ul>
      <FormError>{error}</FormError>
      <div className={modal.actions}>
        <button type="button" className={modal.cancel} onClick={onClose}>Zadrži</button>
        <button type="button" className={`button ${styles.deleteButton}`} disabled={busy} onClick={withdraw}>{busy ? 'Sačekaj...' : 'Povuci i obriši merenja'}</button>
      </div>
    </Modal>
  )
}
