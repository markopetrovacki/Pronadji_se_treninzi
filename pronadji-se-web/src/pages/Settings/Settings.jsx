import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useAuth } from '../../auth.jsx'
import {
  forgotPassword, getMyData, getSecurity, googleLinkUrl, logoutEverywhere, rememberNext,
  resendVerification,
} from '../../authApi.js'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import { FormError } from '../../components/form/fields.jsx'
import Icon from '../../components/Icon.jsx'
import UserNav from '../../components/UserNav.jsx'
import { dayOf, today } from '../../dates.js'
import { formatDate } from '../../format.js'
import { getEmailSettings, updateEmailSettings } from '../../messagesApi.js'
import { getBodyConsent, getCollaboration, getProfile, grantBodyConsent } from '../../profileApi.js'
import { SCOPES } from '../../trainers.js'
import { useLoad } from '../../useLoad.js'
import Resend from '../Auth/Resend.jsx'
import Loading from '../Profile/Loading.jsx'
import ShareModal from '../Requests/ShareModal.jsx'
import DeleteAccountModal from './DeleteAccountModal.jsx'
import PasswordModal from './PasswordModal.jsx'
import WithdrawConsentModal from './WithdrawConsentModal.jsx'
import styles from './Settings.module.css'

const SECTIONS = [
  ['nalog', 'Nalog'],
  ['sta-trener-vidi', 'Šta trener vidi'],
  ['saglasnost', 'Saglasnost za telesne podatke'],
  ['email', 'Obaveštenja na email'],
  ['moji-podaci', 'Moji podaci'],
  ['brisanje', 'Brisanje naloga'],
]
const BECOME_TRAINER = ['postani-trener', 'Postani trener']

export default function Settings() {
  const { user } = useAuth()
  const { state, hash } = useLocation()
  const [open, setOpen] = useState(null) // null | 'password' | 'logout' | 'share' | 'withdraw' | 'delete'
  const [notice, setNotice] = useState('')
  const { data, error, reload } = useLoad(async () => {
    const [security, profile, consent, collaboration, emails] = await Promise.all([
      getSecurity(), getProfile(), getBodyConsent(), getCollaboration(), getEmailSettings(),
    ])
    return { security, profile, consent, collaboration, emails }
  }, 'podesavanja')

  // Link sa # može da se otvori tek kad podaci stignu
  const loaded = data !== null
  useEffect(() => {
    if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [loaded, hash])
  if (!data) return <Loading error={error} onRetry={reload} />

  const { security, profile, consent, collaboration, emails } = data
  // Ko je već trener, ovaj deo ne vidi
  const sections = user.is_trainer ? SECTIONS : SECTIONS.toSpliced(1, 0, BECOME_TRAINER)
  const close = () => setOpen(null)
  const done = async (text) => {
    await reload()
    setNotice(text)
    close()
  }

  return (
    <>
      <title>Podešavanja | Pronađi se</title>
      <UserNav />
      <div className={styles.page}>
        <div className="container">
          <h1>Podešavanja</h1>
          <p className={styles.intro}>Tvoj nalog, šta deliš i sa kim, i šta ti šaljemo.</p>
          <FormError>{error || state?.error}</FormError>
          <p role="status">{notice && <span className={styles.notice}><Icon name="kvacica-zelena" />{notice}</span>}</p>

          <div className={styles.columns}>
            <nav className={styles.menu} aria-label="Na ovoj strani">
              {sections.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
            </nav>
            <div className={styles.sections}>
              <Account user={user} security={security} profile={profile} onOpen={setOpen} />
              {!user.is_trainer && <BecomeTrainer />}
              <Sharing collaboration={collaboration} onOpen={() => setOpen('share')} />
              <Consent consent={consent} onGrant={async () => { await grantBodyConsent(); await done('Saglasnost je sačuvana.') }} onWithdraw={() => setOpen('withdraw')} />
              <Emails settings={emails} verified={user.email_verified} trainer={user.is_trainer} />
              <MyData />
              <section id="brisanje" className={`${styles.card} ${styles.dangerCard}`}>
                <h2>Brisanje naloga</h2>
                <p>Trajno brišemo profil, merenja, planove, treninge i poruke. Ako želiš da ih sačuvaš, prvo preuzmi svoje podatke.</p>
                <button type="button" className={`button ${styles.deleteButton}`} onClick={() => setOpen('delete')}>Obriši nalog</button>
              </section>
            </div>
          </div>
        </div>
      </div>

      {open === 'password' && (
        <PasswordModal onClose={close} onSaved={() => done('Lozinka je promenjena, a ostali uređaji su odjavljeni.')} />
      )}
      {open === 'logout' && (
        <ConfirmModal
          title="Odjavi sve uređaje?"
          text="Odjavljuješ se svuda, i na ovom uređaju. Posle se ponovo prijavi."
          confirm="Odjavi sve"
          cancel="Odustani"
          onConfirm={logoutEverywhereAndLeave}
          onClose={close}
        />
      )}
      {open === 'share' && (
        <ShareModal
          request={{ trainer_name: collaboration.trainer_name }}
          collaboration={collaboration}
          consent={!!consent}
          onClose={close}
          onSaved={() => done('Sačuvano. Trener vidi samo ono što je izabrano.')}
        />
      )}
      {open === 'withdraw' && (
        <WithdrawConsentModal onClose={close} onSaved={() => done('Saglasnost je povučena, a telesni podaci su obrisani.')} />
      )}
      {open === 'delete' && (
        <DeleteAccountModal user={user} hasPassword={security.has_password} onClose={close} />
      )}
    </>
  )
}

/** Cela stranica se ponovo učitava, da u memoriji ne ostanu podaci odjavljenog naloga. */
async function logoutEverywhereAndLeave() {
  await logoutEverywhere()
  window.location.assign('/prijava')
}

function Row({ label, value, children }) {
  return (
    <div className={styles.row}>
      <div>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
      <div className={styles.action}>{children}</div>
    </div>
  )
}

function Account({ user, security, profile, onOpen }) {
  const [message, setMessage] = useState('')
  const addPassword = async () => {
    try {
      await forgotPassword(user.email)
      setMessage('Poslali smo ti link na email.')
    } catch (problem) {
      setMessage(problem.message)
    }
  }
  return (
    <section id="nalog" className={styles.card}>
      <h2>Nalog</h2>
      <dl>
        <Row label="Email adresa" value={user.email}>
          {user.email_verified ? <span className={styles.good}>Potvrđena</span> : (
            <><span className={styles.warning}>Nije potvrđena</span><Resend send={resendVerification} /></>
          )}
        </Row>
        <Row label="Lozinka" value={security.has_password ? '••••••••••' : 'Nije postavljena'}>
          {security.has_password
            ? <button type="button" onClick={() => onOpen('password')}>Promeni</button>
            : message ? <span role="status">{message}</span> : <button type="button" onClick={addPassword}>Dodaj</button>}
        </Row>
        <Row label="Prijava preko Google naloga" value={security.google_connected ? 'Povezano' : 'Nije povezano'}>
          {!security.google_connected && <a href={googleLinkUrl} onClick={() => rememberNext('/podesavanja')}>Poveži</a>}
        </Row>
        <Row label="Telefon" value={profile.phone ?? 'Nije unet'}><Link to="/moj-profil">{profile.phone ? 'Izmeni' : 'Dodaj'} na profilu</Link></Row>
        <Row label="Lični podaci i cilj" value="Ime, datum rođenja, grad, cilj treninga"><Link to="/moj-profil">Izmeni na profilu</Link></Row>
        {user.is_trainer && <Row label="Trenerski profil" value="Opis, radno vreme, kontakt i diplome"><Link to="/trener/profil">Izmeni</Link></Row>}
        <Row label="Prijavljeni uređaji" value="Izgubljen telefon ili tuđ računar?"><button type="button" onClick={() => onOpen('logout')}>Odjavi sve uređaje</button></Row>
      </dl>
    </section>
  )
}

/** Od običnog naloga pravi trenerski. Podaci o radu upisuju se na sledećoj stranici. */
function BecomeTrainer() {
  return (
    <section id="postani-trener" className={`${styles.card} ${styles.trainerCard}`}>
      <h2>Postani trener</h2>
      <p>Radiš kao personalni trener? Svoj nalog možeš da pretvoriš u trenerski, besplatno.</p>
      <ul>
        <li>Dobijaš trenerski panel: klijente, zahteve, termine i poruke</li>
        <li>Tvoj lični profil, plan treninga i merenja ostaju isti</li>
        <li>Na stranici Treneri si tek kada popuniš i objaviš trenerski profil</li>
      </ul>
      <Link to="/registracija/trener" className="button button-purple">Pretvori u trenerski nalog</Link>
    </section>
  )
}

function Sharing({ collaboration, onOpen }) {
  return (
    <section id="sta-trener-vidi" className={styles.card}>
      <h2>Šta trener vidi</h2>
      {collaboration ? (
        <>
          <p>{collaboration.trainer_name} vidi tvoj plan treninga, ime, cilj i iskustvo, i ono što je ovde dozvoljeno. Kada nešto isključiš, trener to više ne vidi od tog trenutka.</p>
          <ul className={styles.scopes}>
            {Object.entries(SCOPES).map(([scope, label]) => {
              const shared = collaboration.shared.includes(scope)
              return <li key={scope} className={shared ? styles.on : undefined}>{label}<b>{shared ? 'vidi' : 'ne vidi'}</b></li>
            })}
          </ul>
          <button type="button" className="button button-outline" onClick={onOpen}>Promeni šta deliš</button>
        </>
      ) : (
        <p>
          Trenutno nemaš trenera, pa tvoje podatke vidiš samo ti. Šta deliš biraš uz svaki zahtev, na stranici{' '}
          <Link to="/moji-zahtevi" className={styles.link}>Moji zahtevi</Link>.
        </p>
      )}
    </section>
  )
}

function Consent({ consent, onGrant, onWithdraw }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const grant = async () => {
    setBusy(true)
    setError('')
    try {
      await onGrant()
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }
  return (
    <section id="saglasnost" className={styles.card}>
      <h2>Saglasnost za telesne podatke</h2>
      <p>Bez nje ne možemo da čuvamo tvoja merenja.</p>
      <div className={`${styles.consent} ${consent ? '' : styles.missing}`}>
        <div>
          <strong>{consent ? 'Saglasnost je data' : 'Saglasnost nije data'}</strong>
          <small>{consent ? formatDate(dayOf(consent.granted_at)) : 'Dozvoljavam da Pronađi se čuva moje telesne podatke radi praćenja napretka.'}</small>
        </div>
        {consent
          ? <button type="button" className={styles.red} onClick={onWithdraw}>Povuci saglasnost</button>
          : <button type="button" disabled={busy} onClick={grant}>Daj saglasnost</button>}
      </div>
      <FormError>{error}</FormError>
    </section>
  )
}

/** Svaka promena se čuva odmah. */
function Emails({ settings, verified, trainer }) {
  const [values, setValues] = useState(settings)
  const [error, setError] = useState('')
  const items = [
    ['new_message', 'Nova poruka'],
    ['request_status', trainer ? 'Novi zahtevi i odgovori na zahteve' : 'Odgovor na tvoj zahtev treneru'],
    ['measurement_reminder', 'Podsetnik za novo merenje, na svaka 3 meseca'],
  ]
  const change = async ({ target: { name, checked } }) => {
    setValues((old) => ({ ...old, [name]: checked }))
    setError('')
    try {
      await updateEmailSettings({ [name]: checked })
    } catch (problem) {
      setValues((old) => ({ ...old, [name]: !checked }))
      setError(problem.message)
    }
  }
  return (
    <section id="email" className={styles.card}>
      <h2>Obaveštenja na email</h2>
      <p>{verified ? 'Promena se čuva odmah. Obaveštenja na sajtu stižu uvek.' : 'Da bi stizala, prvo potvrdi svoju email adresu. Obaveštenja na sajtu stižu uvek.'}</p>
      <div className={styles.switches}>
        {items.map(([name, label]) => (
          <label key={name}><input type="checkbox" role="switch" name={name} checked={values[name]} onChange={change} />{label}</label>
        ))}
      </div>
      <FormError>{error}</FormError>
    </section>
  )
}

function MyData() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const download = async () => {
    setBusy(true)
    setError('')
    try {
      const file = new Blob([JSON.stringify(await getMyData(), null, 2)], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = `pronadji-se-moji-podaci-${today()}.json`
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }
  return (
    <section id="moji-podaci" className={styles.card}>
      <h2>Moji podaci</h2>
      <p>Preuzmi fajl sa onim što čuvamo o tebi: profil, merenja, ciljevi, planovi, treninzi i poruke. U njemu su i lični podaci, pa ga čuvaj na sigurnom.</p>
      <FormError>{error}</FormError>
      <button type="button" className="button button-outline" disabled={busy} onClick={download}>{busy ? 'Sačekaj...' : 'Preuzmi moje podatke'}</button>
    </section>
  )
}
