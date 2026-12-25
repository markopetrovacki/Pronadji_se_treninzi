import { useState } from 'react'
import { GIRTHS, digitsOf, latestOf, unitOf } from '../../body.js'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { FormError, NumberField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import { formatDate, formatNumber, isoDate, parseNumber } from '../../format.js'
import { deleteMeasurement, saveMeasurement, updateProfile } from '../../profileApi.js'
import BodyConsent, { CONSENT_ERROR } from './BodyConsent.jsx'
import {
  hasValues, measurementErrors, measurementFrom, saveConsent, toInput,
} from './measurementForm.js'
import styles from './MeasurementModal.module.css'

const MAIN = [
  { field: 'weight_kg', label: 'Telesna masa', suffix: 'kg' },
  { field: 'body_fat_pct', label: 'Telesne masti', suffix: '%' },
  { field: 'muscle_mass_kg', label: 'Mišićna masa', suffix: 'kg' },
]
const SCALE = [
  { field: 'body_water_pct', label: 'Voda', suffix: '%' },
  { field: 'protein_kg', label: 'Proteinska masa', suffix: 'kg' },
  { field: 'bone_mineral_kg', label: 'Mineralna gustina', suffix: 'kg' },
  { field: 'visceral_fat_level', label: 'Visceralne masti', suffix: 'nivo' },
  { field: 'body_score', label: 'Ocena tela', suffix: '/ 100' },
]

/**
 * Upis novog merenja, ili izmena postojećeg ako je prosleđeno `measurement`.
 * onSaved se poziva i posle brisanja.
 * save: drugi način čuvanja, kada merenje klijentu upisuje trener
 */
export default function MeasurementModal({ data, measurement, save = saveMeasurement, onClose, onSaved }) {
  const { profile, measurements, consent } = data
  const [date, setDate] = useState(measurement?.measured_on ?? isoDate())
  const [deleting, setDeleting] = useState(false)
  // Poredi se sa merenjima pre izabranog datuma
  const earlier = measurements.filter((m) => m.id !== measurement?.id && m.measured_on <= date)

  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const found = measurementErrors(form)
      const day = form.get('measured_on')
      if (!day || day > isoDate()) found.measured_on = 'Izaberi datum koji nije u budućnosti.'
      if (!consent && !form.get('body_consent')) found.body_consent = CONSENT_ERROR
      return collect(found)
    },
    async (form) => {
      if (!hasValues(form)) throw new Error('Unesi bar jednu vrednost.')
      await saveConsent(form)
      const height = parseNumber(form.get('height_cm'))
      if (height) await updateProfile({ height_cm: height })
      await save(measurementFrom(form, measurement), measurement?.id)
      await onSaved()
    },
  )

  const field = ({ field: name, label, suffix = 'cm' }) => {
    const previous = latestOf(earlier, name)
    return (
      <NumberField
        key={name}
        name={name}
        label={label}
        suffix={suffix}
        note={previous && `prethodno: ${formatNumber(previous.value, digitsOf(name))} ${suffix}`}
        placeholder={previous ? `npr. ${formatNumber(previous.value)}` : ''}
        defaultValue={toInput(measurement?.[name])}
        error={errors[name]}
      />
    )
  }
  const scaleOpen = SCALE.some((item) => (measurement?.[item.field] ?? null) !== null || errors[item.field])

  return (
    <Modal
      title={measurement ? 'Izmeni merenje' : 'Unesi nova merenja'}
      text={measurement ? authorText(measurement) : 'Izaberi datum i upiši samo ono što imaš.'}
      onClose={onClose}
    >
      <form {...formProps} className={styles.form}>
        <div className={styles.dateRow}>
          <div className={styles.date}>
            <TextField
              label="Datum merenja"
              name="measured_on"
              type="date"
              max={isoDate()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              error={errors.measured_on}
            />
          </div>
          {earlier.length > 0 && (
            <p className={styles.previous}>
              Prethodno merenje: {formatDate(earlier[0].measured_on)}
            </p>
          )}
        </div>

        <div className={styles.grid}>
          {!profile.height_cm && (
            <NumberField
              name="height_cm"
              label="Visina"
              suffix="cm"
              placeholder="npr. 175"
              error={errors.height_cm}
            />
          )}
          {MAIN.map(field)}
        </div>

        <details className={styles.more} open={scaleOpen}>
          <summary>Još podataka sa vage (nije obavezno)</summary>
          <div className={styles.grid}>{SCALE.map(field)}</div>
        </details>

        <h3 className={styles.subtitle}>Obimi</h3>
        <div className={styles.grid}>
          {GIRTHS.map((item) => field({ ...item, suffix: unitOf(item.field) }))}
        </div>

        {!consent && <BodyConsent error={errors.body_consent} />}

        {!measurement && earlier.length > 0 && (
          <p className={styles.hint}>
            <Icon name="kvacica-zelena" />
            Promene će se automatski uporediti sa prethodnim merenjem.
          </p>
        )}
        <FormError>{error}</FormError>

        <div className={styles.actions}>
          {measurement && (
            <DeleteButton
              asking={deleting}
              onAsk={setDeleting}
              onDelete={async () => {
                await deleteMeasurement(measurement.id)
                await onSaved()
              }}
            />
          )}
          <button type="button" className={styles.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Sačuvaj merenja</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}

function authorText(measurement) {
  const author = measurement.by_trainer
    ? `Uneo/la trener ${measurement.entered_by_name ?? '(obrisan nalog)'}`
    : 'Tvoj unos'
  return measurement.edited_on ? `${author} · izmenjeno ${formatDate(measurement.edited_on)}` : author
}

/** Brisanje traži potvrdu, jer ne može da se vrati. */
function DeleteButton({ asking, onAsk, onDelete }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const remove = async () => {
    setBusy(true)
    try {
      await onDelete()
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }

  if (!asking) {
    return (
      <button type="button" className={styles.delete} onClick={() => onAsk(true)}>
        Obriši merenje
      </button>
    )
  }
  return (
    <p className={styles.confirm} role="alert">
      {error || 'Trajno obrisati?'}
      <button type="button" className={styles.delete} disabled={busy} onClick={remove}>Obriši</button>
      <button type="button" disabled={busy} onClick={() => onAsk(false)}>Ne</button>
    </p>
  )
}
