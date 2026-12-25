import { Link, NavLink } from 'react-router'
import Icon from '../../components/Icon.jsx'
import styles from './PlanHead.module.css'

const TABS = [
  { to: '/moj-plan', label: 'Pregled i kalendar', end: true },
  { to: '/moj-plan/treninzi', label: 'Moji treninzi' },
  { to: '/moj-plan/gotovi', label: 'Gotovi planovi' },
]

/** Naslov i kartice na svim stranicama Mog plana. back: na telefonu link „nazad“ umesto kartica */
export default function PlanHead({ title = 'Moj plan treninga', phoneTitle, text, back, children }) {
  return (
    <>
      <div className={`${styles.head} ${back ? styles.inner : ''}`}>
        <div className="container">
          <p className={styles.path}>
            <Link to="/moj-profil">Moj profil</Link><span aria-hidden="true"> / </span>
            {back ? <Link to="/moj-plan">Moj plan treninga</Link> : 'Moj plan treninga'}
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
      <nav className={styles.tabs} aria-label="Moj plan">
        <div className="container">
          {TABS.map((tab) => <NavLink key={tab.to} to={tab.to} end={tab.end}>{tab.label}</NavLink>)}
        </div>
      </nav>
    </>
  )
}
