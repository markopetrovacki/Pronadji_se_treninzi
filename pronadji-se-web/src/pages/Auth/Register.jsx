import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { getCities, getSpecialties, register, saveTrainer } from '../../authApi.js'
import {
  Checkbox, Choices, FormError, PasswordField, SelectField, SubmitButton, TextArea, TextField,
} from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import * as check from '../../components/form/validate.js'
import { MIN_AGE, birthDateError, latestBirthDate } from '../Profile/personalForm.js'
import GoogleButton from './GoogleButton.jsx'
import { homeOf } from './GuestOnly.jsx'
import styles from './Auth.module.css'

const WORK_MODES = [
  { value: 'in_person', label: 'Uživo' },
  { value: 'online', label: 'Online' },
]

const yearsError = (value) => {
  if (!/^\d{1,2}$/.test(value.trim()) || Number(value) > 60) return 'Upiši broj od 0 do 60.'
}

const accountErrors = (data, trainer) => ({
  first_name: check.required(data.get('first_name'), 'Upiši ime.'),
  last_name: check.required(data.get('last_name'), 'Upiši prezime.'),
  birth_date: birthDateError(data.get('birth_date'), true),
  email: check.email(data.get('email')),
  password: check.newPassword(data.get('password')),
  repeated: trainer ? undefined : check.repeatedPassword(data.get('repeated'), data.get('password')),
  terms: check.required(data.get('terms'), 'Za nalog je potrebno da prihvatiš uslove.'),
})

const trainerErrors = (data) => ({
  city_id: check.required(data.get('city_id'), 'Izaberi grad.'),
  years: yearsError(data.get('years')),
  work_modes: check.required(data.get('work_modes'), 'Izaberi bar jedan način rada.'),
  specialty_ids: check.required(data.get('specialty_ids'), 'Izaberi bar jednu oblast.'),
  client_data: check.required(data.get('client_data'), 'Potrebna je tvoja saglasnost.'),
})

const accountFrom = (data) => ({
  first_name: data.get('first_name').trim(),
  last_name: data.get('last_name').trim(),
  birth_date: data.get('birth_date'),
  email: data.get('email').trim(),
  password: data.get('password'),
})

const trainerFrom = (data) => ({
  city_id: Number(data.get('city_id')),
  // U bazi je godina početka rada, pa iskustvo samo raste svake godine
  training_since: new Date().getFullYear() - Number(data.get('years')),
  works_in_person: data.getAll('work_modes').includes('in_person'),
  works_online: data.getAll('work_modes').includes('online'),
  specialty_ids: data.getAll('specialty_ids').map(Number),
  bio: data.get('bio').trim() || null,
})

/**
 * Registracija korisnika i trenera na istoj stranici, da upisano ime i email ostanu
 * kada neko promeni vrstu naloga.
 *
 * Ko je već prijavljen (na primer preko Google-a), na /registracija/trener dopunjava samo
 * podatke o radu i tako od običnog naloga pravi trenerski.
 */
export default function Register() {
  const trainer = useParams().type === 'trener'
  const { user, refresh, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname, state } = useLocation()
  const member = !!user

  const { formProps, errors, error, sending } = useSubmit(
    (data) => check.collect({
      ...(!member && accountErrors(data, trainer)),
      ...(trainer && trainerErrors(data)),
    }),
    async (data) => {
      if (!member) await register(accountFrom(data))
      if (trainer) {
        try {
          await saveTrainer(trainerFrom(data))
        } catch (problem) {
          if (member) throw problem
          // Nalog već postoji: ostaju samo polja o radu, da korisnik pokuša ponovo
          await refresh()
          throw new Error('Nalog je napravljen, ali podaci o radu nisu sačuvani. Pošalji ih ponovo.')
        }
      }
      navigate(member ? '/trener' : '/potvrdi-email')
      await refresh()
    },
  )

  if (user === undefined) return <div className={styles.page} />
  // Dok traje slanje ne preusmeravamo, jer forma sama vodi na sledeću stranicu
  if (user && !sending && (!trainer || user.is_trainer)) return <Navigate to={homeOf(user)} replace />

  return (
    <section className={styles.page}>
      <title>{`${member ? 'Postani trener' : 'Napravi nalog'} | Pronađi se`}</title>
      <div className={`container ${styles.register}`}>
        <div className={styles.panel}>
          <div>
            <h1 className={styles.title}>{member ? 'Postani trener' : 'Napravi nalog'}</h1>
            <p className={styles.muted}>
              {member
                ? 'Ostaje ti isti nalog: plan, merenja i poruke se ne menjaju. Dodaj podatke o svom radu i otvaramo ti trenerski panel.'
                : 'Izaberi kako ćeš koristiti Pronađi se.'}
            </p>
          </div>

          {state?.notice && <p className={styles.notice} role="status">{state.notice}</p>}

          {member ? (
            <div className={styles.connected}>
              <p>
                <strong>{`${user.first_name} ${user.last_name}`.trim()}</strong>
                {user.email}
              </p>
              <button type="button" className={styles.link} onClick={() => logout().catch(() => {})}>
                Koristi drugi nalog
              </button>
            </div>
          ) : (
            <>
              <nav className={styles.types} aria-label="Vrsta naloga">
                <AccountType to="/registracija" current={pathname} title="Treniram">
                  Pravim plan i pratim napredak
                </AccountType>
                <AccountType to="/registracija/trener" current={pathname} title="Ja sam trener">
                  Vodim klijente i njihove planove
                </AccountType>
              </nav>
              <GoogleButton acceptTerms next={trainer ? '/registracija/trener' : ''}>
                <p className={styles.googleTerms}>
                  Nastavkom preko Google-a potvrđuješ da imaš najmanje {MIN_AGE} godina i prihvataš{' '}
                  <Link to="/uslovi-koriscenja" target="_blank">uslove korišćenja</Link> i{' '}
                  <Link to="/politika-privatnosti" target="_blank">politiku privatnosti</Link>.
                </p>
              </GoogleButton>
            </>
          )}

          <form {...formProps}>
            {!member && <AccountFields trainer={trainer} errors={errors} />}
            {trainer && <TrainerFields errors={errors} />}
            <div className={styles.consents} key="consents">
              {!member && <Terms error={errors.terms} />}
              {trainer && (
                <Checkbox
                  name="client_data"
                  label="Podatke klijenata koristiću samo za rad sa njima i neću ih deliti"
                  error={errors.client_data}
                />
              )}
            </div>
            <FormError>{error}</FormError>
            <SubmitButton sending={sending}>
              {trainer ? 'Napravi trenerski nalog' : 'Napravi nalog'}
            </SubmitButton>
          </form>

          {!member && (
            <p className={styles.small}>
              Već imaš nalog? <Link to="/prijava" className={styles.link}>Prijavi se</Link>
            </p>
          )}
        </div>

        <Steps trainer={trainer} />
      </div>
    </section>
  )
}

function Terms({ error }) {
  return (
    <>
      <Checkbox
        name="terms"
        label="Prihvatam uslove korišćenja i politiku privatnosti"
        error={error}
      />
      {/* U novom prozoru, da se ne izgubi ono što je već upisano */}
      <div className={styles.terms}>
        <Link to="/uslovi-koriscenja" target="_blank" className={styles.link}>Uslovi korišćenja</Link>
        <Link to="/politika-privatnosti" target="_blank" className={styles.link}>
          Politika privatnosti
        </Link>
      </div>
    </>
  )
}

function AccountFields({ trainer, errors }) {
  return (
    <>
      {trainer && <h2>Podaci za prijavu</h2>}
      <div className={styles.grid} key="account">
        <TextField
          label="Ime"
          name="first_name"
          autoComplete="given-name"
          maxLength={80}
          placeholder="Tvoje ime"
          error={errors.first_name}
        />
        <TextField
          label="Prezime"
          name="last_name"
          autoComplete="family-name"
          maxLength={80}
          placeholder="Tvoje prezime"
          error={errors.last_name}
        />
        <TextField
          label="Datum rođenja"
          name="birth_date"
          type="date"
          autoComplete="bday"
          max={latestBirthDate()}
          help={`Potrebno je najmanje ${MIN_AGE} godina`}
          error={errors.birth_date}
        />
        <div>
          <TextField
            label="Email adresa"
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            placeholder="ime@email.com"
            error={errors.email}
          />
        </div>
        <PasswordField
          label="Lozinka"
          name="password"
          autoComplete="new-password"
          maxLength={128}
          placeholder="Upiši lozinku"
          help={check.PASSWORD_HELP}
          error={errors.password}
        />
        {!trainer && (
          <PasswordField
            label="Ponovi lozinku"
            name="repeated"
            autoComplete="new-password"
            maxLength={128}
            placeholder="Ponovi lozinku"
            error={errors.repeated}
          />
        )}
      </div>
    </>
  )
}

function AccountType({ to, current, title, children }) {
  return (
    <Link to={to} replace className={styles.type} aria-current={current === to ? 'page' : undefined}>
      <strong>{title}</strong>
      {children}
    </Link>
  )
}

// Redosled po našoj abecedi, jer baza ume da stavi Č, Ć, Š i Ž na kraj
const toOptions = (items) =>
  items
    .map(({ id, name }) => ({ value: id, label: name }))
    .sort((a, b) => a.label.localeCompare(b.label, 'sr-Latn'))

function TrainerFields({ errors }) {
  const [lists, setLists] = useState({ cities: [], specialties: [] })
  const [problem, setProblem] = useState('')

  useEffect(() => {
    Promise.all([getCities(), getSpecialties()])
      .then(([cities, specialties]) => {
        setLists({ cities: toOptions(cities), specialties: toOptions(specialties) })
      })
      .catch((error) => setProblem(error.message))
  }, [])

  return (
    <>
      <h2>Tvoj rad</h2>
      <FormError>{problem}</FormError>
      <div className={styles.grid}>
        <SelectField
          label="Grad"
          name="city_id"
          placeholder="Izaberi grad"
          options={lists.cities}
          error={errors.city_id}
        />
        <TextField
          label="Godine iskustva"
          name="years"
          inputMode="numeric"
          maxLength={2}
          placeholder="npr. 5"
          error={errors.years}
        />
      </div>
      <Choices label="Kako radiš" name="work_modes" options={WORK_MODES} error={errors.work_modes} />
      <Choices
        label="Oblasti (izaberi jednu ili više)"
        name="specialty_ids"
        options={lists.specialties}
        error={errors.specialty_ids}
      />
      <TextArea
        label="Ukratko o tebi"
        name="bio"
        maxLength={5000}
        placeholder="Kome najviše možeš da pomogneš i kako radiš?"
      />
    </>
  )
}

/** Ljubičasti deo: šta sledi posle registracije. */
function Steps({ trainer }) {
  if (trainer) {
    return (
      <aside className={styles.steps}>
        <h2>Vodi klijente na jednom mestu</h2>
        <p>
          Nalog za trenere je besplatan. Od ovih podataka pravimo tvoj profil na stranici Treneri.
        </p>
        <ol>
          <li><strong>Napravi nalog</strong>Osnovni podaci i način rada.</li>
          <li>
            <strong>Dodaj diplomu ako je imaš</strong>
            Kada je proverimo, na profilu dobijaš oznaku „Proverena diploma”.
          </li>
          <li>
            <strong>Primaj zahteve</strong>
            Korisnici ti šalju zahtev, a ti odlučuješ koga prihvataš.
          </li>
        </ol>
      </aside>
    )
  }
  return (
    <aside className={styles.steps}>
      <h2>Tvoj plan počinje ovde</h2>
      <p>Nalog je besplatan. Treba ti samo email i dva minuta.</p>
      <ol>
        <li><strong>Napravi nalog</strong>Ime, email i lozinka.</li>
        <li><strong>Potvrdi email</strong>Klikni na link koji ti pošaljemo.</li>
        <li>
          <strong>Unesi prve podatke</strong>
          Tri kratka koraka. Merenja možeš da dodaš i kasnije.
        </li>
      </ol>
    </aside>
  )
}
