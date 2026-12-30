import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { getCities } from '../../authApi.js'
import Icon from '../../components/Icon.jsx'
import { StarChoice } from '../../components/Stars.jsx'
import { Choices, FormError, ImageField, SelectField, SubmitButton, TextArea, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import { shrinkImage } from '../../images.js'
import { addParkImage, getEquipment, suggestPark } from '../../parksApi.js'
import { useLoad } from '../../useLoad.js'
import { PARKS_PAGE, SURFACES, readLocation } from './parks.js'
import styles from './SuggestPark.module.css'

const STEPS = ['Tačna adresa ili link sa mape', 'Oprema koju park stvarno ima', 'Iskrena ocena od 1 do 5']
// Osvetljenje nije sprava, ali se u formi bira na istom mestu
const LIGHT = 'osvetljenje'

export default function SuggestPark() {
  const { user } = useAuth()
  const [sent, setSent] = useState(false) // false | true | 'bez slike'
  return (
    <section id="predlozi" className={`container ${styles.section}`}>
      <div>
        <span className={styles.badge}>Zajednica</span>
        <h2>Znaš dobar park?</h2>
        <p>Pošalji podatke o parku i svoju ocenu. Pre objave proveravamo podatke, pa se park pojavljuje na mapi i u tabeli.</p>
        <ul>{STEPS.map((step) => <li key={step}><span><Icon name="kvacica-zelena" /></span>{step}</li>)}</ul>
      </div>
      <div className={styles.box}>
        {!user && (
          <div className={styles.message}>
            <h3>Prijavi se da pošalješ park</h3>
            <p>Tako znamo od koga je predlog, a ti kasnije možeš da promeniš svoju ocenu.</p>
            <Link to={`/prijava?dalje=${PARKS_PAGE}`} className="button button-coral">Prijavi se</Link>
          </div>
        )}
        {user && sent && (
          <div className={styles.message} role="status">
            <h3>Hvala, predlog je poslat</h3>
            <p>Park će se pojaviti na mapi kada proverimo podatke.{sent === 'bez slike' && ' Slika nije uspela da se pošalje, ali su svi ostali podaci stigli.'}</p>
            <button type="button" className="button button-outline" onClick={() => setSent(false)}>Pošalji još jedan park</button>
          </div>
        )}
        {user && !sent && <Form onSent={(photoFailed) => setSent(photoFailed ? 'bez slike' : true)} />}
      </div>
    </section>
  )
}

function Form({ onSent }) {
  const { data, error: loadError, reload } = useLoad(async () => {
    const [cities, equipment] = await Promise.all([getCities(), getEquipment()])
    return {
      cities: cities.map((city) => ({ value: city.id, label: city.name })).toSorted((a, b) => a.label.localeCompare(b.label, 'sr-Latn')),
      equipment: [...equipment.map((item) => ({ value: String(item.id), label: item.name })), { value: LIGHT, label: 'Osvetljenje' }],
    }
  }, 'predlog')
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      name: required(form.get('name'), 'Upiši naziv parka.'),
      city_id: required(form.get('city_id'), 'Izaberi grad.'),
      location: required(form.get('location'), 'Upiši adresu ili nalepi link sa mape.')
        ?? (readLocation(form.get('location')).address?.length > 200 ? 'Link je predugačak. Upiši adresu, ili u Google mapama izaberi „Podeli“ i kopiraj kratak link.' : undefined),
    }),
    async (form) => {
      const chosen = form.getAll('equipment')
      const file = form.get('photo')
      const photo = file.size ? await shrinkImage(file) : null
      const park = await suggestPark({
        name: form.get('name').trim(),
        city_id: Number(form.get('city_id')),
        ...readLocation(form.get('location')),
        surface: form.get('surface') || null,
        // Neoznačeno znači „ne znam“, a ne da svetla nema
        has_lighting: chosen.includes(LIGHT) || null,
        equipment_ids: chosen.filter((value) => value !== LIGHT).map(Number),
        description: form.get('description').trim() || null,
        rating: Number(form.get('rating')) || null,
        submitted_name: form.get('submitted_name').trim() || null,
      })
      // Park je već sačuvan, pa greška sa slikom ne sme da vrati korisnika na početak
      const failed = photo && await addParkImage(park.id, photo).then(() => false, () => true)
      onSent(failed)
    },
  )
  if (!data) {
    return (
      <div className={styles.message} role="status">
        <p>{loadError || 'Učitavam...'}</p>
        {loadError && <button type="button" className="button button-outline" onClick={reload}>Pokušaj ponovo</button>}
      </div>
    )
  }
  return (
    <form {...formProps} className={styles.form}>
      <div className={styles.row}>
        <TextField label="Naziv parka" name="name" maxLength={160} placeholder="npr. Limanski park" error={errors.name} />
        <SelectField label="Grad" name="city_id" placeholder="Izaberi grad" options={data.cities} error={errors.city_id} />
      </div>
      <TextField label="Lokacija" name="location" maxLength={2000} placeholder="Adresa ili link sa Google mapa" error={errors.location} />
      <Choices label="Oprema u parku" name="equipment" options={data.equipment} />
      <div className={styles.row}>
        <SelectField label="Podloga" name="surface" placeholder="Gumena / trava / pesak" options={SURFACES.map((value) => ({ value, label: value }))} />
        <StarChoice />
      </div>
      <TextArea label="Opis (opciono)" name="description" rows={3} maxLength={3000} placeholder="Šta treba znati pre dolaska?" />
      <ImageField label="Fotografija parka (opciono)" name="photo" help="Pošalji samo sliku koju si ti napravio/la, bez prepoznatljivih lica." />
      <TextField label="Tvoje ime (opciono)" name="submitted_name" maxLength={80} placeholder="Prikazuje se kao „Poslao/la: ime“" />
      <FormError>{error}</FormError>
      <div className={styles.send}>
        <SubmitButton sending={sending} wide={false}>Pošalji park na proveru</SubmitButton>
        <small>Park objavljujemo nakon provere podataka.</small>
      </div>
    </form>
  )
}
