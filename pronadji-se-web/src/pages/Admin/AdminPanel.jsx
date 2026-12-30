import { useEffect, useRef } from 'react'
import { Link, NavLink, Outlet, useLocation, useMatch, useOutletContext } from 'react-router'
import { getAdminSummary } from '../../adminApi.js'
import { useAuth } from '../../auth.jsx'
import Badge from '../../components/Badge.jsx'
import { useInterval } from '../../useInterval.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'

const REFRESH = 60_000
const NOTHING = { reviews: 0, certificates: 0, parks: 0, questions: 0, feedback: 0 }

/** { summary, reloadSummary }: koliko čega čeka, za stranice u admin delu */
export const useAdmin = () => useOutletContext()

/** Meni i okvir za sve admin stranice. */
export default function AdminPanel() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const phone = usePhone()
  // Na telefonu otvoreno pitanje zauzima ceo ekran
  const hidden = useMatch('/admin/pitanja/:id') && phone
  const { data: summary, error, reload } = useLoad(
    () => (user.is_admin ? getAdminSummary() : NOTHING), pathname,
  )
  useInterval(reload, REFRESH)

  // Na telefonu meni ne staje ceo, pa se pomera do otvorene stranice
  const menu = useRef(null)
  const ready = summary !== null
  useEffect(() => {
    const active = menu.current?.querySelector('.active')
    if (active) menu.current.scrollLeft = active.offsetLeft - menu.current.offsetLeft - 16
  }, [pathname, ready])
  if (!summary) return <Loading error={error} onRetry={reload} />

  const links = user.is_admin ? [
    { to: '/admin', label: 'Pregled', end: true },
    { to: '/admin/objave', label: 'Objave' },
    { to: '/admin/utisci', label: 'Utisci', badge: summary.reviews },
    { to: '/admin/diplome', label: 'Diplome', badge: summary.certificates },
    { to: '/admin/parkovi', label: 'Parkovi', badge: summary.parks },
    { to: '/admin/pitanja', label: 'Pitanja', badge: summary.questions },
    { to: '/admin/predlozi', label: 'Predlozi', badge: summary.feedback },
    { to: '/admin/autori', label: 'Autori' },
    { to: '/admin/korisnici', label: 'Korisnici' },
  ] : [{ to: '/admin/objave', label: 'Moje objave' }]
  return (
    <>
      {!hidden && (
        <nav className={panel.menu} aria-label="Admin deo">
          <div ref={menu} className="container">
            {links.map(({ label, badge, ...link }) => (
              <NavLink key={link.to} {...link}>{label}<Badge count={badge} /></NavLink>
            ))}
          </div>
        </nav>
      )}
      <Outlet context={{ summary, reloadSummary: reload }} />
    </>
  )
}

/** Naslov i okvir jedne admin stranice. side: dugmad ili kartice desno od naslova */
export function Page({ title, text, side, children }) {
  return (
    <div className={panel.page}>
      <title>{`${title} | Admin | Pronađi se`}</title>
      <div className="container">
        <div className={panel.head}>
          <div>
            <h1>{title}</h1>
            {text && <p>{text}</p>}
          </div>
          {side}
        </div>
        {children}
      </div>
    </div>
  )
}

export function NoAccess({ writer }) {
  return (
    <div className={panel.page}>
      <title>Nemaš pristup | Pronađi se</title>
      <div className={`container ${panel.empty}`}>
        <h1>Ovaj deo je za administratore</h1>
        <p>{writer ? 'Ti možeš da pišeš i uređuješ svoje objave.' : 'Ako misliš da treba da imaš pristup, piši nam.'}</p>
        {writer
          ? <Link to="/admin/objave" className="button button-coral">Moje objave</Link>
          : <Link to="/podrska" className="button button-coral">Pitaj tim</Link>}
      </div>
    </div>
  )
}
