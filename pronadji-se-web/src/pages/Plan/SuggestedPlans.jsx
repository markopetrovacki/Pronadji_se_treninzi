import { useState } from 'react'
import { Link } from 'react-router'
import { EXPERIENCE, EXPERIENCE_OPTIONS, GOALS, PLACES, PLACE_OPTIONS } from '../../body.js'
import { getSuggestedPlans, getTemplates } from '../../planApi.js'
import { getProfile } from '../../profileApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import PlanHead from './PlanHead.jsx'
import SuggestedPlan from './SuggestedPlan.jsx'
import { sortByFit } from './suggest.js'
import styles from './SuggestedPlans.module.css'

/**
 * Gotovi planovi sajta. Najbolji za korisnika su prvi.
 * Trenutno se ne prikazuju: kad planovi budu spremni, vrati rutu /moj-plan/gotovi u App.jsx i karticu u PlanHead.jsx.
 */
export default function SuggestedPlans() {
  const [place, setPlace] = useState('')
  const [experience, setExperience] = useState('')
  const [open, setOpen] = useState(null)
  const { data, error, reload } = useLoad(async () => {
    const [plans, profile, templates] = await Promise.all([getSuggestedPlans(), getProfile(), getTemplates()])
    return { plans: sortByFit(plans, profile), templates }
  }, 'gotovi')
  if (!data) return <Loading error={error} onRetry={reload} />

  const shown = data.plans.filter((plan) =>
    (!place || plan.place === place) && (!experience || plan.experience === experience))

  return (
    <>
      <title>Gotovi planovi | Pronađi se</title>
      <PlanHead
        title="Gotovi planovi"
        text="Izaberi plan, zadaj početak, i svi treninzi se sami upisuju u kalendar."
        back={{ to: '/moj-plan/kalendar', label: 'Moj plan' }}
      />
      <div className={styles.content}>
        <div className="container">
          {data.plans.length > 0 && (
            <div className={styles.filters}>
              <Filter label="Mesto" options={PLACE_OPTIONS} value={place} onChange={setPlace} />
              <Filter label="Nivo" options={EXPERIENCE_OPTIONS} value={experience} onChange={setExperience} />
            </div>
          )}
          <div className={styles.list}>
            {shown.map((plan) => (
              <div key={plan.id} className={styles.card}>
                {open === plan.id ? (
                  <SuggestedPlan plan={plan} templates={data.templates} />
                ) : (
                  <div className={styles.row}>
                    <div>
                      <h2>{plan.name}</h2>
                      <p>{[GOALS[plan.goal], EXPERIENCE[plan.experience].toLowerCase(), `${plan.days_per_week} puta nedeljno`, PLACES[plan.place].toLowerCase()].join(' · ')}</p>
                    </div>
                    <button type="button" className="button button-outline" onClick={() => setOpen(plan.id)}>Pogledaj plan</button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {!shown.length && (
            <div className={styles.nothing}>
              <h2>{data.plans.length ? 'Nema plana za izabrani filter' : 'Gotovi planovi uskoro stižu'}</h2>
              <p>Do tada napravi svoj trening i zakaži ga za dane koji ti odgovaraju.</p>
              <Link to="/moj-plan/kalendar?sablon=novi#treninzi" className="button button-coral">Napravi trening</Link>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

function Filter({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label}>
      {[{ value: '', label: 'Sve' }, ...options].map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}
