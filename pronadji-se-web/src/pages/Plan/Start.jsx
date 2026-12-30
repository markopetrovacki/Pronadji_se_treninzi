import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import PlanHead from './PlanHead.jsx'
import styles from './Start.module.css'

/** Početak za korisnika koji još nema ni plan ni treninge. */
export default function Start({ onCreate, onAdd }) {
  return (
    <>
      <PlanHead
        phoneTitle="Moj plan"
        text="Još nemaš plan. Napravi svoj ili pozovi trenera."
      />
      <section className={styles.start}>
        <div className="container">
          <h2>Kako želiš da počneš?</h2>
          <div className={styles.options}>
            <Option title="Napravi sam/a" text="Biraš dane, vežbe, serije i ponavljanja. Možeš da kreneš i od jednog treninga." main>
              <button type="button" className="button button-coral" onClick={onCreate}>Napravi plan</button>
            </Option>
            <Option title="Radi sa trenerom" text="Izaberi trenera i zajedno uređujte isti plan i kalendar.">
              <Link to="/treneri" className="button button-outline">Pronađi trenera</Link>
            </Option>
          </div>
        </div>
      </section>
      <section className={styles.empty}>
        <div className="container">
          <div>
            <span><Icon name="kalendar" /></span>
            <h2>Kalendar je prazan</h2>
            <p>Treninzi se pojavljuju čim ih zakažeš.</p>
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
