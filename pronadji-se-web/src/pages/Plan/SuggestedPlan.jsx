import { Link, useNavigate } from 'react-router'
import { EXPERIENCE, GOALS, PLACES } from '../../body.js'
import { FormError, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import { DAY_SHORT, today } from '../../dates.js'
import { getPlans, getSuggestedPlan, savePlan, takeSuggestedPlan } from '../../planApi.js'
import { duration, exerciseCount } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import styles from './SuggestedPlan.module.css'

/** Jedan gotov plan: raspored po danima i forma za prihvatanje. change: link ka ostalim planovima, onTaken: posle prihvatanja */
export default function SuggestedPlan({ plan, templates, title, change, onTaken }) {
  const navigate = useNavigate()
  const { data, error: loadError } = useLoad(
    async () => {
      const [detail, plans] = await Promise.all([getSuggestedPlan(plan.id), getPlans()])
      return { detail, active: plans.find((item) => item.status === 'active') }
    },
    plan.id,
  )
  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const weeks = Number(form.get('weeks'))
      return collect({
        starts_on: !form.get('starts_on') || form.get('starts_on') < today() ? 'Izaberi današnji ili neki naredni dan.' : undefined,
        weeks: !Number.isInteger(weeks) || weeks < 1 || weeks > 12 ? 'Upiši broj od 1 do 12.' : undefined,
      })
    },
    async (form) => {
      if (data?.active) await savePlan({ status: 'finished' }, data.active.id)
      await takeSuggestedPlan(plan.id, { starts_on: form.get('starts_on'), weeks: Number(form.get('weeks')) })
      navigate(`/moj-plan/kalendar?dan=${form.get('starts_on')}`)
      await onTaken?.()
    },
  )

  return (
    <article>
      <div className={styles.head}>
        <div>
          <h2>{title ?? plan.name}</h2>
          <p>
            {[title && plan.name, GOALS[plan.goal], EXPERIENCE[plan.experience].toLowerCase(), `${plan.days_per_week} puta nedeljno`, PLACES[plan.place].toLowerCase()]
              .filter(Boolean).join(' · ')}
          </p>
        </div>
        <span>Još nije sačuvano</span>
      </div>
      <ol className={styles.week}>
        {DAY_SHORT.map((name, index) => {
          const training = data?.detail.days.find((item) => item.weekday === index + 1)
          const template = templates.find((item) => item.id === training?.template_id)
          return (
            <li key={name} className={training ? styles.training : undefined}>
              <small>{name}</small>
              <strong>{training ? training.template_name : 'Odmor'}</strong>
              <span>
                {!training ? 'Šetnja ili istezanje' : template && [template.duration_min && duration(template.duration_min), exerciseCount(template.exercise_count)].filter(Boolean).join(' · ')}
              </span>
            </li>
          )
        })}
      </ol>
      <p className={styles.note}>
        Prve dve nedelje biraj lakšu težinu i uči tehniku. Ako imaš povredu ili bolest, prvo pitaj lekara.
      </p>
      {data?.active && (
        <p className={styles.warning}>
          Trenutni plan „{data.active.name}“ se završava kada prihvatiš ovaj: njegovi budući treninzi
          se brišu iz kalendara, a urađeni ostaju.
        </p>
      )}
      <form {...formProps} className={styles.form}>
        <div className={styles.fields}>
          <TextField label="Početak" name="starts_on" type="date" min={today()} defaultValue={today()} error={errors.starts_on} />
          <TextField label="Trajanje" name="weeks" type="number" min={1} max={12} suffix="nedelja" defaultValue={4} error={errors.weeks} />
        </div>
        <div className={styles.actions}>
          <SubmitButton sending={sending || !data} wide={false}>{sending || data ? 'Prihvati i počni' : 'Učitavam...'}</SubmitButton>
          {change && <Link to="/moj-plan/gotovi" className="button button-outline">Promeni predlog</Link>}
        </div>
      </form>
      <FormError>{error || loadError}</FormError>
    </article>
  )
}
