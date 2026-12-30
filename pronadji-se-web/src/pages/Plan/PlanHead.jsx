import { Link, useLocation } from 'react-router'
import Icon from '../../components/Icon.jsx'
import styles from './PlanHead.module.css'

const TABS = [
  { to: '/moj-plan/kalendar#pregled', label: 'Pregled' },
  { to: '/moj-plan/kalendar#kalendar', label: 'Kalendar' },
  { to: '/moj-plan/kalendar#treninzi', label: 'Moji treninzi' },
  { to: '/moj-plan/kalendar#evidencija', label: 'Evidencija', wide: true },
  { to: '/moj-plan/kalendar#ciljevi', label: 'Ciljevi' },
  { to: '/moj-plan/kalendar#istorija', label: 'Istorija' },
  { to: '/moj-plan/kalendar#statistika', label: 'Statistika' },
]

/** Naslov i kartice na stranicama Mog plana. back: na telefonu link „nazad“ umesto kartica */
export default function PlanHead({ title = 'Moj plan treninga', phoneTitle, text, back, children }) {
  const { pathname, search, hash } = useLocation()
  const onPlan = pathname === '/moj-plan/kalendar'
  // Bez # u adresi je otvoren vrh stranice, dakle pregled
  const here = onPlan ? pathname + (hash || '#pregled') : pathname

  return (
    <>
      <div className={`${styles.head} ${back ? styles.inner : ''}`}>
        <div className="container">
          <Link to={back ? '/moj-plan/kalendar' : '/moj-profil'} className={`${styles.up} ${back ? styles.wide : ''}`}>
            <Icon name="levo" />{back ? 'Moj plan treninga' : 'Moj profil'}
          </Link>
          {back && (
            <Link to={back.to} className={styles.back}><Icon name="levo" />{back.label}</Link>
          )}
          <div className={styles.row}>
            <div>
              <h1>
                {phoneTitle ? (
                  <>
                    <span className={styles.wide}>{title}</span>
                    <span className={styles.phone}>{phoneTitle}</span>
                  </>
                ) : title}
              </h1>
              {text && <p className={styles.text}>{text}</p>}
            </div>
            {children && <div className={styles.actions}>{children}</div>}
          </div>
        </div>
      </div>
      <nav className={`${styles.tabs} ${back ? styles.wide : ''}`} aria-label="Moj plan">
        <div className="container">
          {TABS.map(({ to, label, wide }) => (
            // Izabrani dan i otvoren trening ostaju i kad se pređe na drugi deo stranice
            <Link key={to} to={onPlan ? to.replace('#', `${search}#`) : to} className={wide ? styles.wide : undefined} aria-current={here === to ? 'page' : undefined}>{label}</Link>
          ))}
        </div>
      </nav>
    </>
  )
}
