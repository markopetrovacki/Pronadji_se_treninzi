import { NavLink } from 'react-router'
import { useUnread } from '../unread.jsx'
import { accountLinks } from '../navigation.js'
import Badge from './Badge.jsx'
import styles from './UserNav.module.css'

/** Traka ispod headera na stranicama naloga. Profil, plan, trenerski panel i admin deo su samo u meniju. */
export default function UserNav() {
  const { unread } = useUnread()
  return (
    <nav className={styles.nav} aria-label="Moj nalog">
      <div className="container">
        {accountLinks(unread).map((link) => <NavLink key={link.to} to={link.to}>{link.label}<Badge count={link.badge} /></NavLink>)}
      </div>
    </nav>
  )
}
