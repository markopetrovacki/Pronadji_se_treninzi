import { Link, useLocation } from 'react-router'
import Icon from '../../components/Icon.jsx'
import styles from './PlanHead.module.css'

const TABS = [
  { to: '/moj-plan/kalendar#pregled', label: 'Pregled' },
  { to: '/moj-plan/kalendar#kalendar', label: 'Kalendar' },
  { to: '/moj-plan/kalendar#evidencija', label: 'Evidencija', wide: true },
  { to: '/moj-plan/kalendar#ciljevi', label: 'Ciljevi' },
  { to: '/moj-plan/kalendar#istorija', label: 'Istorija' },
  { to: '/moj-plan/kalendar#statistika', label: 'Statistika' },
  { to: '/moj-plan/treninzi', label: 'Moji treninzi' },
  { to: '/moj-plan/gotovi', label: 'Gotovi planovi' },
]

/** Naslov i kartice na svim stranicama Mog plana. back: na telefonu link „nazad“ umesto kartica */
export default function PlanHead({ title = 'Moj plan treninga', phoneTitle, text, back, children }) {
  const { pathname, hash } = useLocation()
  // Bez # u adresi je otvoren vrh stranice, dakle pregled
  const here = pathname === '/moj-plan/kalendar' ? pathname + (hash || '#pregled') : pathname

  return (
    <>
      <div className={`${styles.head} ${back ? styles.inner : ''}`}>
        <div className="container">
          <p className={styles.path}>
            <Link to="/moj-profil">Moj profil</Link><span aria-hidden="true"> / </span>
            {back ? <Link to="/moj-plan/kalendar">Moj plan treninga</Link> : 'Moj plan treninga'}
          </p>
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
            <Link key={to} to={to} className={wide ? styles.wide : undefined} aria-current={here.startsWith(to) ? 'page' : undefined}>{label}</Link>
          ))}
        </div>
      </nav>
    </>
  )
}
