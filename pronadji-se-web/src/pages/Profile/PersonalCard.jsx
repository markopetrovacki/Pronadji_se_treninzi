import { useState } from 'react'
import { Link } from 'react-router'
import { FIGURES, GOAL_OPTIONS } from '../../body.js'
import { ageFrom, formatDate, formatNumber } from '../../format.js'
import { updateProfile } from '../../profileApi.js'
import styles from './PersonalCard.module.css'

export default function PersonalCard({ data, onEdit, onChanged }) {
  const { profile, city, collaboration } = data
  const rows = [
    ['Datum rođenja', profile.birth_date && `${formatDate(profile.birth_date)} (${ageFrom(profile.birth_date)} god.)`],
    ['Grad', city],
    ['Visina', profile.height_cm && `${formatNumber(profile.height_cm)} cm`],
    ['Figura', FIGURES[profile.figure]],
    ['Email', profile.email],
    ['Telefon', profile.phone],
  ]
  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <h3>Lični podaci</h3>
        <button type="button" onClick={onEdit}>Izmeni</button>
      </div>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <button type="button" onClick={onEdit} aria-label={`Dodaj: ${label}`}>Dodaj</button>}</dd>
          </div>
        ))}
      </dl>
      <GoalSelect value={profile.goal} onChanged={onChanged} />
      <div className={styles.trainer}>
        {collaboration ? (
          <>
            <small>Moj personalni trener</small>
            <strong>{collaboration.trainer_name}</strong>
            <Link to={`/treneri/${collaboration.trainer_id}`}>Pogledaj profil</Link>
          </>
        ) : (
          <>
            <strong>Još nemaš trenera</strong>
            <p>Možeš da vežbaš i sam/a. Trenera dodaješ kad god želiš.</p>
            <Link to="/treneri">Pronađi trenera</Link>
          </>
        )}
      </div>
    </div>
  )
}

/** Čuva se odmah po izboru. */
function GoalSelect({ value, onChanged }) {
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const change = async (event) => {
    setSaving(true)
    setError('')
    try {
      await updateProfile({ goal: event.target.value })
      await onChanged()
    } catch (problem) {
      setError(problem.message)
    }
    setSaving(false)
  }
  return (
    <label className={styles.goal}>
      Cilj treninga
      <select value={value ?? ''} disabled={saving} onChange={change}>
        <option value="" disabled>Izaberi cilj</option>
        {GOAL_OPTIONS.map((goal) => <option key={goal.value} value={goal.value}>{goal.label}</option>)}
      </select>
      {error && <span role="alert">{error}</span>}
    </label>
  )
}
