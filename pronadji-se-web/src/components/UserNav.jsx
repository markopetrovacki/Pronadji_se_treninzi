import { NavLink } from 'react-router'
import { useAuth } from '../auth.jsx'
import { useUnread } from '../unread.jsx'
import { userLinks } from '../navigation.js'
import Badge from './Badge.jsx'
import styles from './UserNav.module.css'

/** Traka sa stranicama prijavljenog korisnika, ispod headera. */
export default function UserNav() {
  const { user } = useAuth()
  const { unread } = useUnread()
  return (
    <nav className={styles.nav} aria-label="Moj nalog">
      <div className="container">
        {userLinks(user, unread).map((link) => <NavLink key={link.to} to={link.to}>{link.label}<Badge count={link.badge} /></NavLink>)}
      </div>
    </nav>
  )
}
