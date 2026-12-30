import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { resendVerification, verifyEmail } from '../../authApi.js'
import AuthCard from './AuthCard.jsx'
import { homeOf } from './GuestOnly.jsx'
import Resend from './Resend.jsx'
import { tokenFrom } from './token.js'
import styles from './Auth.module.css'

/** Sa #token= iz emaila potvrđuje adresu, a bez njega kaže korisniku da pogleda poštu. */
export default function ConfirmEmail() {
  const token = tokenFrom(useLocation().hash)
  return token ? <FromLink key={token} token={token} /> : <CheckInbox />
}

function CheckInbox() {
  const { user } = useAuth()
  if (user === undefined) return <Waiting title="Potvrdi email" />
  if (user === null) return <LoginFirst title="Potvrdi email" />
  if (user.email_verified) return <Confirmed user={user} />
  return (
    <AuthCard title="Potvrdi email" icon="koverta">
      <p className={styles.text}>
        Poslali smo link na {user.email}. Klikni na njega da potvrdiš svoju adresu.
        Ako ga ne vidiš, pogledaj i folder Nepoželjno (Spam).
      </p>
      <Link to={homeOf(user)} className="button button-coral">Nastavi</Link>
      <p className={styles.small}>
        Email nije stigao ni posle nekoliko minuta? Pošalji ga ponovo.
      </p>
      <div className={styles.links}><Resend send={resendVerification} /></div>
    </AuthCard>
  )
}

function FromLink({ token }) {
  const { user, refresh } = useAuth()
  const [state, setState] = useState('checking') // checking | done | offline | invalid

  useEffect(() => {
    let active = true
    verifyEmail(token)
      .then(refresh)
      .then(() => active && setState('done'))
      .catch((problem) => active && setState(problem.status === 400 ? 'invalid' : 'offline'))
    return () => { active = false }
  }, [token, refresh])

  if (state === 'checking') return <Waiting title="Potvrđujemo email" />
  if (state === 'done') return <Confirmed user={user} />
  if (state === 'offline') {
    return (
      <AuthCard title="Potvrda nije uspela" icon="koverta">
        <p className={styles.text}>Server trenutno nije dostupan. Pokušaj ponovo za koji minut.</p>
        <button type="button" className="button button-coral" onClick={() => location.reload()}>
          Pokušaj ponovo
        </button>
      </AuthCard>
    )
  }
  if (!user) return <LoginFirst title="Link više ne važi" />
  if (user.email_verified) return <Confirmed user={user} />
  return (
    <AuthCard title="Link više ne važi" icon="koverta">
      <p className={styles.text}>Zatraži novi i poslaćemo ga na {user.email}.</p>
      <div className={styles.links}><Resend send={resendVerification} /></div>
    </AuthCard>
  )
}

function Waiting({ title }) {
  return (
    <AuthCard title={title} icon="koverta">
      <p className={styles.text} role="status">Sačekaj trenutak...</p>
    </AuthCard>
  )
}

function Confirmed({ user }) {
  return (
    <AuthCard title="Email je potvrđen" icon="koverta">
      <p className={styles.text} role="status">Sve je spremno. Dobro došao/la!</p>
      <Link to={user ? homeOf(user) : '/prijava'} className="button button-coral">
        {user ? 'Nastavi' : 'Prijavi se'}
      </Link>
    </AuthCard>
  )
}

/** Novi link može da zatraži samo prijavljen korisnik. */
function LoginFirst({ title }) {
  return (
    <AuthCard title={title} icon="koverta">
      <p className={styles.text}>Prijavi se, pa ćemo ti poslati novi link za potvrdu emaila.</p>
      <Link to="/prijava?dalje=/potvrdi-email" className="button button-coral">Prijavi se</Link>
    </AuthCard>
  )
}
