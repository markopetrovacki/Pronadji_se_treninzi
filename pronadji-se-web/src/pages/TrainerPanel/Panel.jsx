import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useMatch, useOutletContext } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { useUnread } from '../../unread.jsx'
import { usePhone } from '../../usePhone.js'
import Badge from '../../components/Badge.jsx'
import { getSummary } from '../../trainerApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import styles from './Panel.module.css'

/** Meni trenera i okvir za sve stranice panela. Ko nije trener, dobija poziv da to postane. */
export default function Panel() {
  const { user } = useAuth()
  return user.is_trainer ? <Menu /> : <NotTrainer />
}

/** { summary, reloadSummary }: brojke iz menija, za stranice u panelu */
export const usePanel = () => useOutletContext()

function Menu() {
  const { pathname } = useLocation()
  const { unread } = useUnread()
  // Na telefonu otvoren razgovor zauzima ceo ekran
  const phone = usePhone()
  const hidden = useMatch('/trener/poruke/:id') && phone
  // Pri svakom prelasku na drugu stranicu brojke se osvežavaju
  const { data: summary, error, reload } = useLoad(getSummary, pathname)
  // Na telefonu meni ne staje ceo, pa se pomera do otvorene stranice
  const menu = useRef(null)
  const ready = summary !== null
  useEffect(() => {
    const active = menu.current?.querySelector('.active')
    if (active) menu.current.scrollLeft = active.offsetLeft - menu.current.offsetLeft - 16
  }, [pathname, ready])
  if (!summary) return <Loading error={error} onRetry={reload} />

  const links = [
    { to: '/trener', label: 'Pregled', end: true },
    { to: '/trener/klijenti', label: 'Klijenti' },
    { to: '/trener/treninzi', label: 'Treninzi' },
    { to: '/trener/zahtevi', label: 'Zahtevi', badge: summary.pending },
    { to: '/trener/poruke', label: 'Poruke', badge: unread.trainer_messages + unread.trainer_notifications },
    { to: '/trener/utisci', label: 'Utisci' },
    { to: '/trener/profil', label: 'Trenerski profil' },
  ]
  return (
    <>
      {!hidden && <nav className={styles.menu} aria-label="Trenerski panel">
        <div ref={menu} className="container">
          {links.map(({ label, badge, ...link }) => (
            <NavLink key={link.to} {...link}>
              {label}
              <Badge count={badge} />
            </NavLink>
          ))}
        </div>
      </nav>}
      <Outlet context={{ summary, reloadSummary: reload }} />
    </>
  )
}

function NotTrainer() {
  return (
    <div className={styles.page}>
      <title>Trenerski panel | Pronađi se</title>
      <div className={`container ${styles.empty}`}>
        <h1>Ovo je deo za trenere</h1>
        <p>Od svog naloga možeš da napraviš i trenerski. Tvoj plan i merenja ostaju isti.</p>
        <Link to="/registracija/trener" className="button button-coral">Otvori trenerski nalog</Link>
      </div>
    </div>
  )
}
