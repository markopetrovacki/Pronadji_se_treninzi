import { Link } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Icon from '../../components/Icon.jsx'
import styles from './PlanCta.module.css'

const TEXTS = {
  'kod-kuce': {
    title: 'Nemaš vremena za teretanu? Napravi plan za kod kuće.',
    text: 'Izaberi broj treninga i vreme – plan bez opreme je spreman za nekoliko minuta.',
  },
  trcanje: {
    title: 'Svaki maraton je počeo jednim korakom.',
    text: 'Izaberi dane – tvoj plan trčanja je spreman za nekoliko minuta.',
    button: 'Kreiraj plan trčanja',
    to: '/sportovi/trcanje#plan',
  },
}
const DEFAULT = {
  title: 'Spreman? Napravi svoj plan.',
  text: 'Izaberi cilj, dane i vežbe – tvoj nedeljni plan je spreman za nekoliko minuta.',
}

/** Ljubičasti poziv na dnu stranice. Gosta vodi na registraciju, a prijavljenog na njegov plan. */
export default function PlanCta({ sport }) {
  const { user } = useAuth()
  const { title, text, button, to } = TEXTS[sport] ?? DEFAULT
  return (
    <section className={`${styles.cta} ${sport === 'trcanje' ? styles.track : ''}`}>
      <div className="container">
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <Link to={to ?? (user ? '/moj-plan/kalendar' : '/registracija')} className="button button-coral">
          {button ?? (user ? 'Kreiraj plan' : 'Kreiraj svoj nalog')} <Icon name="strelica-desno-bela" />
        </Link>
      </div>
    </section>
  )
}
