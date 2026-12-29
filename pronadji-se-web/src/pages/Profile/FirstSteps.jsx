import { Link } from 'react-router'
import { EXPERIENCE, GOALS, PLACES } from '../../body.js'
import { formatDate } from '../../format.js'
import styles from './FirstSteps.module.css'

/** Šta je novi korisnik već završio. Nestaje kada napravi prvi plan. */
export const isNew = ({ profile, measurements, plans }) =>
  !profile.goal || !measurements.length || !plans.length

export default function FirstSteps({ data, onMeasure }) {
  const { profile, measurements, plans } = data
  const goalText = [
    GOALS[profile.goal],
    EXPERIENCE[profile.experience],
    profile.days_per_week && `${profile.days_per_week} puta nedeljno`,
    PLACES[profile.place],
  ].filter(Boolean).join(', ')

  const steps = [
    { title: 'Napravi nalog', done: true, text: `Gotovo ${formatDate(profile.member_since)}` },
    {
      title: 'Izaberi cilj',
      done: !!profile.goal,
      text: profile.goal ? goalText : 'Reci nam šta želiš da postigneš i koliko možeš da treniraš.',
      action: <Link to="/prvi-unos?korak=3">Izaberi cilj</Link>,
    },
    {
      title: 'Unesi početna merenja',
      done: measurements.length > 0,
      text: measurements.length
        ? `Gotovo ${formatDate(measurements.at(-1).measured_on)}`
        : 'Dovoljne su visina i telesna masa.',
      action: <button type="button" onClick={onMeasure}>Unesi merenja</button>,
    },
    {
      title: 'Napravi prvi plan',
      done: plans.length > 0,
      text: 'Predložićemo ti raspored prema tvom cilju.',
      action: <Link to="/moj-plan/kalendar">Napravi plan</Link>,
    },
    { title: 'Upiši prvi trening', done: false, text: 'Kada završiš trening, upiši šta si odradio/la.' },
  ]
  const done = steps.filter((step) => step.done).length
  const next = steps.find((step) => !step.done)

  return (
    <div className={styles.card}>
      <div className={styles.progress}>
        <strong>{done} od {steps.length} završeno</strong>
        <div aria-hidden="true">
          {steps.map((step, index) => (
            <span key={step.title} className={index < done ? styles.full : undefined} />
          ))}
        </div>
      </div>
      <ol>
        {steps.map((step) => (
          <li key={step.title} className={`${step.done ? styles.done : ''} ${step === next ? styles.next : ''}`}>
            <div>
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </div>
            {!step.done && step.action}
          </li>
        ))}
      </ol>
    </div>
  )
}
