import { NavLink } from 'react-router'
import Badge from '../../components/Badge.jsx'
import UserNav from '../../components/UserNav.jsx'
import { useUnread } from '../../unread.jsx'
import styles from './Messages.module.css'

/** Naslov i kartice Poruke | Obaveštenja. Iste su za korisnika i za trenera, samo na drugim adresama. */
export default function Head({ trainer, text, children }) {
  const { unread } = useUnread()
  const base = trainer ? '/trener' : ''
  const [messages, notifications] = trainer
    ? [unread.trainer_messages, unread.trainer_notifications]
    : [unread.messages, unread.notifications]
  return (
    <>
      {!trainer && <UserNav />}
      <div className={`${styles.page} ${trainer ? styles.trainer : ''}`}>
        <div className="container">
          <div className={styles.head}>
            <div>
              <h1>Poruke i obaveštenja</h1>
              <p>{text}</p>
            </div>
            <nav className={styles.tabs} aria-label="Poruke i obaveštenja">
              <NavLink to={`${base}/poruke`}>Poruke<Badge count={messages} /></NavLink>
              <NavLink to={`${base}/obavestenja`}>Obaveštenja<Badge count={notifications} /></NavLink>
            </nav>
          </div>
          {children}
        </div>
      </div>
    </>
  )
}
