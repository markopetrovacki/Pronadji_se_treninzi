import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { getSuggestedPlans, getTemplates } from '../../planApi.js'
import { getProfile } from '../../profileApi.js'
import { useLoad } from '../../useLoad.js'
import PlanHead from './PlanHead.jsx'
import SuggestedPlan from './SuggestedPlan.jsx'
import { bestPlan } from './suggest.js'
import styles from './Start.module.css'

/** Početak za korisnika koji još nema ni plan ni treninge. */
export default function Start({ onCreate, onAdd, onTaken }) {
  const { data } = useLoad(async () => {
    const [plans, profile, templates] = await Promise.all([getSuggestedPlans(), getProfile(), getTemplates()])
    return { plan: bestPlan(plans, profile), templates }
  }, 'predlog')

  return (
    <>
      <PlanHead
        phoneTitle="Moj plan"
        text="Još nemaš plan. Kreni od našeg predloga, napravi svoj ili pozovi trenera."
      />
      <section className={styles.start}>
        <div className="container">
          <h2>Kako želiš da počneš?</h2>
          <div className={styles.options}>
            <Option title="Uzmi naš predlog" text="Raspored prema tvom cilju, iskustvu i broju dana. Posle ga menjaš kako želiš." main>
              {data?.plan
                ? <a href="#predlog" className="button button-coral">Pogledaj predlog</a>
                : <Link to="/moj-plan/gotovi" className="button button-coral">Pogledaj planove</Link>}
            </Option>
            <Option title="Napravi sam/a" text="Biraš dane, vežbe, serije i ponavljanja. Možeš da kreneš i od jednog treninga.">
              <button type="button" className="button button-outline" onClick={onCreate}>Napravi plan</button>
            </Option>
            <Option title="Radi sa trenerom" text="Izaberi trenera i zajedno uređujte isti plan i kalendar.">
              <Link to="/treneri" className="button button-outline">Pronađi trenera</Link>
            </Option>
          </div>
        </div>
      </section>
      {data?.plan && (
        <section id="predlog" className={styles.suggested}>
          <div className="container">
            <SuggestedPlan plan={data.plan} templates={data.templates} title="Predlog za tebe" change onTaken={onTaken} />
          </div>
        </section>
      )}
      <section className={styles.empty}>
        <div className="container">
          <div>
            <span><Icon name="kalendar" /></span>
            <h2>Kalendar je prazan</h2>
            <p>Treninzi se pojavljuju čim prihvatiš ili napraviš plan.</p>
            <button type="button" className="button button-outline" onClick={onAdd}>Dodaj jedan trening</button>
          </div>
        </div>
      </section>
    </>
  )
}

function Option({ title, text, main, children }) {
  return (
    <div className={main ? styles.main : undefined}>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  )
}
