import { useState } from 'react'
import { Link } from 'react-router'
import { getCities, getSpecialties } from '../../authApi.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import {
  Checkbox, Choices, FormError, NumberField, SelectField, SubmitButton, TextArea, TextField,
} from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, email, required } from '../../components/form/validate.js'
import ProfilePhoto from '../../components/ProfilePhoto.jsx'
import Icon from '../../components/Icon.jsx'
import { addCertificate, deleteCertificate, saveWorkingHours, updateTrainer } from '../../trainerApi.js'
import { AVAILABILITY } from '../../trainers.js'
import { getOwnTrainer } from '../../trainersApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import modal from '../Profile/MeasurementModal.module.css'
import WorkingHours from './WorkingHours.jsx'
import panel from './Panel.module.css'
import styles from './TrainerProfile.module.css'

const AVAILABILITY_OPTIONS = Object.entries(AVAILABILITY).map(([value, label]) => ({ value, label }))
const NO_CITY = '0'

export default function TrainerProfile() {
  const { data, error, reload } = useLoad(async () => {
    const [trainer, cities, specialties] = await Promise.all([getOwnTrainer(), getCities(), getSpecialties()])
    return { trainer, cities, specialties }
  }, 'profil')
  if (!data) return <Loading error={error} onRetry={reload} />

  const { trainer } = data
  return (
    <div className={panel.page}>
      <title>Trenerski profil | Pronađi se</title>
      <div className="container">
        <div className={panel.head}>
          <div>
            <h1>Trenerski profil</h1>
            <p>Ovo klijenti vide na stranici Treneri.</p>
          </div>
        </div>
        <div className={styles.columns}>
          <Details data={data} onSaved={reload} />
          <aside>
            <section className={panel.card}>
              <h2 className={styles.photoTitle}>Tvoja slika</h2>
              <ProfilePhoto help="Klijenti je vide na stranici Treneri i u porukama. Ista slika je i na tvom profilu." />
            </section>
            <Publish trainer={trainer} onSaved={reload} />
            <WorkingHours hours={trainer.working_hours} onSave={async (hours) => { await saveWorkingHours(hours); await reload() }} />
            <Certificates items={trainer.certificates} onSaved={reload} />
          </aside>
        </div>
      </div>
    </div>
  )
}

/** Objavljivanje ili sakrivanje profila. */
function Publish({ trainer, onSaved }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const missing = [
    !trainer.headline && 'kratak opis',
    !trainer.bio && 'biografiju',
    !trainer.works_in_person && !trainer.works_online && 'način rada',
  ].filter(Boolean)
  const published = trainer.is_published

  const change = async () => {
    setBusy(true)
    setError('')
    try {
      await updateTrainer({ is_published: !published })
      await onSaved()
    } catch (problem) {
      setError(problem.message)
    }
    setBusy(false)
  }

  return (
    <section className={`${panel.card} ${styles.publish}`}>
      <h2>{published ? 'Profil je javan' : 'Profil nije javan'}</h2>
      <p>
        {published ? 'Klijenti mogu da te nađu i da ti pošalju zahtev.'
          : missing.length ? `Pre objavljivanja upiši i sačuvaj: ${missing.join(', ')}.`
            : 'Sve je spremno. Kada ga objaviš, pojavljuje se na stranici Treneri.'}
      </p>
      <FormError>{error}</FormError>
      <button type="button" className={`button ${published ? 'button-outline' : 'button-coral'}`} disabled={busy || (!published && missing.length > 0)} onClick={change}>
        {published ? 'Sakrij profil' : 'Objavi profil'}
      </button>
      {published && <Link to={`/treneri/${trainer.id}`} className={panel.link}>Pogledaj kako te vide klijenti</Link>}
    </section>
  )
}

function Details({ data, onSaved }) {
  const { trainer, cities, specialties } = data
  const [saved, setSaved] = useState(false)
  const thisYear = new Date().getFullYear()
  const text = (form, name) => form.get(name).trim() || null
  const number = (form, name) => (form.get(name).trim() ? Number(form.get(name)) : null)

  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const year = number(form, 'training_since')
      const places = number(form, 'max_clients')
      const youtube = form.get('youtube').trim()
      const instagram = form.get('instagram').trim()
      const inRange = (value, min, max) => value === null || (Number.isInteger(value) && value >= min && value <= max)
      return collect({
        headline: trainer.is_published ? required(form.get('headline'), 'Javni profil mora da ima kratak opis.') : undefined,
        bio: trainer.is_published ? required(form.get('bio'), 'Javni profil mora da ima biografiju.') : undefined,
        training_since: inRange(year, 1950, thisYear) ? undefined : `Upiši godinu od 1950. do ${thisYear}.`,
        max_clients: inRange(places, 1, 500) ? undefined : 'Upiši ceo broj od 1 do 500.',
        modes: form.getAll('modes').length ? undefined : 'Izaberi bar jedan način rada.',
        specialty_ids: form.getAll('specialty_ids').length > 10 ? 'Izaberi najviše 10 oblasti.' : undefined,
        contact_email: form.get('contact_email').trim() ? email(form.get('contact_email')) : undefined,
        instagram: !instagram || /^@?[A-Za-z0-9._]{1,30}$/.test(instagram) ? undefined : 'Upiši samo korisničko ime, na primer @ana.trener.',
        youtube: !youtube || /^https:\/\/(www\.)?(youtube\.com|youtu\.be)\/\S+$/.test(youtube) ? undefined : 'Upiši ceo link, na primer https://www.youtube.com/@kanal.',
      })
    },
    async (form) => {
      const modes = form.getAll('modes')
      await updateTrainer({
        headline: text(form, 'headline'),
        bio: text(form, 'bio'),
        specialty_ids: form.getAll('specialty_ids').map(Number),
        city_id: Number(form.get('city_id')) || null,
        workplace: text(form, 'workplace'),
        training_since: number(form, 'training_since'),
        works_in_person: modes.includes('in_person'),
        works_online: modes.includes('online'),
        availability: form.get('availability'),
        max_clients: number(form, 'max_clients'),
        contact_email: text(form, 'contact_email'),
        instagram: text(form, 'instagram'),
        youtube: text(form, 'youtube'),
      })
      await onSaved()
      setSaved(true)
    },
  )
  const onChange = (event) => {
    formProps.onChange(event)
    setSaved(false)
  }

  return (
    <form {...formProps} onChange={onChange} className={`${panel.card} ${modal.form}`}>
      <h2>O tebi</h2>
      <TextField label="Kratak opis" name="headline" maxLength={160} placeholder="npr. Trener snage: jasan plan i podrška od prvog treninga" defaultValue={trainer.headline ?? ''} help="Jedna rečenica ispod tvog imena." error={errors.headline} />
      <TextArea label="Biografija" name="bio" rows={7} maxLength={5000} placeholder="Kako radiš, sa kim najviše voliš da radiš i šta klijent može da očekuje." defaultValue={trainer.bio ?? ''} error={errors.bio} />
      <Choices label="Čime se baviš" name="specialty_ids" options={specialties.map((item) => ({ value: item.id, label: item.name }))} selected={trainer.specialties.map((item) => item.id)} help="Najviše 10 oblasti." error={errors.specialty_ids} />

      <h2>Gde i kako radiš</h2>
      <Choices label="Način rada" name="modes" options={[{ value: 'in_person', label: 'Uživo' }, { value: 'online', label: 'Online' }]} selected={[trainer.works_in_person && 'in_person', trainer.works_online && 'online']} error={errors.modes} />
      <div className={modal.grid}>
        <SelectField label="Grad" name="city_id" options={[{ value: NO_CITY, label: 'Nije izabrano' }, ...cities.map((city) => ({ value: city.id, label: city.name }))]} defaultValue={trainer.city_id ?? NO_CITY} />
        <TextField label="Mesto treninga" name="workplace" maxLength={160} placeholder="npr. teretana i adresa" defaultValue={trainer.workplace ?? ''} error={errors.workplace} />
        <NumberField label="Trener od godine" name="training_since" inputMode="numeric" maxLength={4} placeholder={`npr. ${thisYear - 5}`} defaultValue={trainer.training_since ?? ''} error={errors.training_since} />
        <NumberField label="Najviše klijenata" name="max_clients" inputMode="numeric" maxLength={3} placeholder="bez ograničenja" defaultValue={trainer.max_clients ?? ''} help="Preko ovog broja ne možeš da prihvatiš zahtev." error={errors.max_clients} />
      </div>
      <Choices single label="Da li primaš klijente" name="availability" options={AVAILABILITY_OPTIONS} selected={trainer.availability} help="Dok je popunjeno, niko ne može da ti pošalje zahtev." />

      <h2>Kontakt</h2>
      <p className={styles.muted}>Nije obavezno. Ovo je javno i vide ga svi posetioci sajta.</p>
      <div className={modal.grid}>
        <TextField label="Email" name="contact_email" type="email" autoCapitalize="none" maxLength={254} defaultValue={trainer.contact_email ?? ''} error={errors.contact_email} />
        <TextField label="Instagram" name="instagram" autoCapitalize="none" maxLength={31} placeholder="@korisnicko.ime" help="Klijentima savetujemo da ti se prvo jave na mrežama, pa ga obavezno upiši." defaultValue={trainer.instagram ?? ''} error={errors.instagram} />
        <TextField label="YouTube" name="youtube" type="url" autoCapitalize="none" maxLength={200} placeholder="https://www.youtube.com/@kanal" defaultValue={trainer.youtube ?? ''} error={errors.youtube} />
      </div>
      <FormError>{error}</FormError>
      <div className={modal.actions}>
        {saved && <p className={styles.saved} role="status"><Icon name="kvacica-zelena" />Sačuvano</p>}
        <SubmitButton sending={sending} wide={false}>Sačuvaj profil</SubmitButton>
      </div>
    </form>
  )
}

const CERTIFICATE_STATUS = { pending: 'Čeka proveru', approved: 'Provereno', rejected: 'Nije odobreno' }

function Certificates({ items, onSaved }) {
  const [adding, setAdding] = useState(false)
  const thisYear = new Date().getFullYear()
  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const year = form.get('year').trim()
      return collect({
        title: required(form.get('title'), 'Upiši naziv diplome ili kursa.'),
        year: !year || (/^\d{4}$/.test(year) && year >= 1950 && year <= thisYear) ? undefined : 'Godina nije ispravna.',
        agree: form.get('agree') ? undefined : 'Potvrdi da su podaci tačni.',
      })
    },
    async (form) => {
      await addCertificate({
        title: form.get('title').trim(),
        issuer: form.get('issuer').trim() || null,
        year: Number(form.get('year')) || null,
      })
      await onSaved()
      setAdding(false)
    },
  )
  return (
    <section className={panel.card}>
      <h2>Diplome i kursevi</h2>
      <p className={styles.muted}>Na profilu se vide tek kada ih proverimo.</p>
      <ul className={styles.certificates}>
        {items.map((item) => (
          <li key={item.id}>
            <strong>{item.title}</strong>
            <span>{[item.issuer, item.year].filter(Boolean).join(' · ')}</span>
            <small className={styles[item.status]}>{CERTIFICATE_STATUS[item.status]}</small>
            <ConfirmButton question="Obrisati diplomu?" onConfirm={async () => { await deleteCertificate(item.id); await onSaved() }}>Obriši</ConfirmButton>
          </li>
        ))}
      </ul>
      {adding ? (
        <form {...formProps} className={modal.form}>
          <TextField label="Naziv" name="title" maxLength={160} placeholder="npr. Licenca za personalnog trenera" error={errors.title} />
          <TextField label="Ko ju je izdao (nije obavezno)" name="issuer" maxLength={160} />
          <NumberField label="Godina (nije obavezno)" name="year" inputMode="numeric" maxLength={4} error={errors.year} />
          <Checkbox name="agree" label="Podaci su tačni i mogu da pokažem dokument ako bude potrebno." error={errors.agree} />
          <FormError>{error}</FormError>
          <div className={modal.actions}>
            <button type="button" className={modal.cancel} onClick={() => setAdding(false)}>Otkaži</button>
            <SubmitButton sending={sending} wide={false}>Pošalji</SubmitButton>
          </div>
        </form>
      ) : <button type="button" className={`button button-outline ${styles.wide}`} onClick={() => setAdding(true)}>+ Dodaj diplomu</button>}
    </section>
  )
}
