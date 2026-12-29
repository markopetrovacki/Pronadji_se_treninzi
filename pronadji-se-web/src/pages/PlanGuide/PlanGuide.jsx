import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Icon from '../../components/Icon.jsx'
import ForTrainers from './ForTrainers.jsx'
import GuideSection from './GuideSection.jsx'
import HowTo from './HowTo.jsx'
import PlanMaker from './PlanMaker.jsx'
import Videos from './Videos.jsx'
import YourBody from './YourBody.jsx'
import styles from './PlanGuide.module.css'

const STEPS = [
  ['korak-profil', 'Napravi profil', 'Unesi visinu, telesnu masu i procente masti i mišića.'],
  ['telo', 'Vidi svoje telo', 'Pogledaj vizuelni prikaz svojih trenutnih mera.'],
  ['kalendar', 'Složi plan', 'Izaberi cilj, dane i vežbe samostalno ili uz ličnog trenera.'],
  ['korak-napredak', 'Prati napredak', 'Ažuriraj mere i prati kako se približavaš svom cilju.'],
]

/** Moj plan: objašnjava kako sajt funkcioniše. Vide je i gosti, a kalendar je na /moj-plan/kalendar. */
export default function PlanGuide() {
  const { user } = useAuth()
  const { search } = useLocation()
  const [params] = useSearchParams()
  // Stari linkovi ka kalendaru, npr. /moj-plan?dan=2026-12-28
  if (params.has('dan') || params.has('prikaz')) return <Navigate to={`/moj-plan/kalendar${search}`} replace />

  // Prijavljen korisnik već ima profil, pa ga dugmad vode pravo tamo
  const profile = user ? '/moj-profil' : '/registracija'
  return (
    <>
      <Hero user={user} />
      <GuideSection theme="mint" title="Kako to funkcioniše" text="Četiri koraka od profila do napretka.">
        <ol className={styles.steps}>
          {STEPS.map(([icon, title, text], index) => (
            <li key={title}>
              <span>0{index + 1}</span>
              <i><Icon name={icon} size={24} /></i>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </GuideSection>
      <GuideSection
        title="Tvoj profil"
        text="Unesi svoje mere da vidiš trenutno stanje i kako se ono menja."
        action={<Link to={profile} className="button button-dark">{user ? 'Otvori moj profil' : 'Napravi profil'}</Link>}
      >
        <YourBody />
      </GuideSection>
      <GuideSection
        theme="mint"
        title="Napravi svoj plan treninga"
        text="Izaberi cilj, mesto, broj dana i nivo treninga za svoj nedeljni raspored."
        action={<Link to={user ? '/moj-plan/gotovi' : '/registracija'} className="button button-dark">{user ? 'Pogledaj gotove planove' : 'Isprobaj plan'}</Link>}
      >
        <PlanMaker />
      </GuideSection>
      <GuideSection
        id="treneri"
        theme="purple"
        title="Za trenere"
        text="Vodi klijente i uređuj planove zajedno s njima na jednom mestu."
        action={<Link to={trainerPage(user)} className="button button-light">{user?.is_trainer ? 'Otvori trenerski panel' : 'Napravi trenerski nalog'}</Link>}
      >
        <ForTrainers />
      </GuideSection>
      <GuideSection
        title="Kako koristiti Pronađi se"
        text="Osam koraka od naloga do napretka – i zašto je svaki od njih važan."
        action={<Link to={profile} className="button button-coral">{user ? 'Otvori moj profil' : 'Napravi nalog'}</Link>}
      >
        <HowTo />
      </GuideSection>
      <GuideSection id="video" theme="mint" title="Video uputstvo" text="Pogledaj kako sajt funkcioniše – od pravljenja naloga do praćenja napretka.">
        <Videos />
      </GuideSection>
    </>
  )
}

const trainerPage = (user) => (user?.is_trainer ? '/trener' : '/registracija/trener')

function Hero({ user }) {
  return (
    <div className={`container ${styles.top}`}>
      <p className={styles.path}><Link to="/">Početna</Link><span aria-hidden="true"> / </span>Moj plan</p>
      <div className={styles.hero}>
        <div>
          <h1>Moj plan</h1>
          <p>Unesi svoje mere, napravi plan treninga i prati napredak na jednom mestu.</p>
          <div className={styles.actions}>
            {user
              ? <Link to="/moj-plan/kalendar" className={`button ${styles.main}`}>Otvori moj plan treninga</Link>
              : <Link to="/registracija" className={`button ${styles.main}`}>Napravi profil</Link>}
            {user && !user.is_trainer
              ? <Link to="/moj-profil" className="button button-light">Moj profil</Link>
              : <Link to={trainerPage(user)} className="button button-light">{user ? 'Trenerski panel' : 'Ja sam trener'}</Link>}
          </div>
        </div>
        <div className={styles.picture}><img src="/slike/moj-plan.png" alt="" /></div>
      </div>
    </div>
  )
}
