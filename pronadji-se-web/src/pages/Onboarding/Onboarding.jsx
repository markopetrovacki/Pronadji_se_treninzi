import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  DAYS_OPTIONS, EXPERIENCE_OPTIONS, GOAL_OPTIONS, PLACE_OPTIONS, SEX_OPTIONS, bmiFrom,
} from '../../body.js'
import {
  Choices, FormError, NumberField, SelectField, SubmitButton, TextField,
} from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import { formatNumber, isoDate, parseNumber } from '../../format.js'
import { saveMeasurement, updateProfile } from '../../profileApi.js'
import BodyConsent, { CONSENT_ERROR } from '../Profile/BodyConsent.jsx'
import Loading from '../Profile/Loading.jsx'
import {
  hasValues, measurementErrors, measurementFrom, numberError, saveConsent, toInput,
} from '../Profile/measurementForm.js'
import { cityOptions, latestBirthDate, personalErrors, personalFrom } from '../Profile/personalForm.js'
import { useProfile } from '../Profile/useProfile.js'
import { markSkipped } from './firstEntry.js'
import styles from './Onboarding.module.css'

const STEPS = [Personal, Body, Goal]

/** Tri koraka posle registracije. Svaki korak se čuva čim korisnik klikne na „Dalje“. */
export default function Onboarding() {
  const { data, error, reload } = useProfile()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()

  if (!data) return <Loading error={error} onRetry={reload} />

  const step = Math.min(3, Math.max(1, Number(params.get('korak')) || 1))
  const goTo = (next) => {
    setParams({ korak: next })
    window.scrollTo(0, 0)
  }
  const Step = STEPS[step - 1]

  return (
    <section className={styles.page}>
      <title>Prvi unos | Pronađi se</title>
      <div className={styles.card}>
        <div className={styles.progress}>
          <p>Korak {step} od 3</p>
          <div aria-hidden="true">
            {STEPS.map((_, index) => <span key={index} className={index < step ? styles.full : undefined} />)}
          </div>
        </div>
        <Step
          key={step}
          data={data}
          onBack={() => goTo(step - 1)}
          onNext={async () => {
            await reload()
            goTo(step + 1)
          }}
          onSkip={() => goTo(step + 1)}
          onLeave={(path) => {
            markSkipped()
            navigate(path)
          }}
        />
      </div>
    </section>
  )
}

function Title({ children, text }) {
  return <div className={styles.title}><h1>{children}</h1><p>{text}</p></div>
}

// ---------- 1. LIČNI PODACI ----------

function Personal({ data, onNext, onLeave }) {
  const { profile, cities } = data
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect(personalErrors(form, { birthRequired: true })),
    async (form) => {
      await updateProfile(personalFrom(form))
      await onNext()
    },
  )
  return (
    <form {...formProps}>
      <Title text="Reci nam nešto o sebi, da plan prilagodimo tebi.">Zdravo, {profile.first_name}!</Title>
      <div className={styles.row}>
        <TextField label="Datum rođenja" name="birth_date" type="date" autoComplete="bday" max={latestBirthDate()} defaultValue={profile.birth_date ?? ''} error={errors.birth_date} />
        <SelectField label="Grad" name="city_id" placeholder="Izaberi grad" options={cityOptions(cities)} defaultValue={profile.city_id ?? ''} />
      </div>
      <Choices
        single
        label="Pol"
        name="figure"
        options={SEX_OPTIONS}
        selected={profile.figure}
        help="Koristimo ga samo za izgled figure na tvom profilu."
      />
      <TextField
        label="Telefon (nije obavezno)"
        name="phone"
        type="tel"
        autoComplete="tel"
        maxLength={29}
        placeholder="+381"
        defaultValue={profile.phone ?? ''}
        help="Vidi ga samo trener koga izabereš, i to ako mu dozvoliš."
        error={errors.phone}
      />
      <FormError>{error}</FormError>
      <div className={styles.actions}>
        <button type="button" className={styles.skip} onClick={() => onLeave('/moj-profil')}>
          Popuniću kasnije
        </button>
        <SubmitButton sending={sending} wide={false}>Dalje</SubmitButton>
      </div>
    </form>
  )
}

// ---------- 2. TELESNI PODACI ----------

function Body({ data, onBack, onNext, onSkip }) {
  const { profile, measurements, consent } = data
  // Ako se korisnik vrati na ovaj korak, menja današnje merenje umesto da pravi drugo
  const existing = measurements.find((m) => m.measured_on === isoDate())
  const [height, setHeight] = useState(toInput(profile.height_cm))
  const [weight, setWeight] = useState(toInput(existing?.weight_kg))

  const { formProps, errors, error, sending } = useSubmit(
    (form) => {
      const found = measurementErrors(form)
      const filled = hasValues(form) || form.get('height_cm').trim()
      if (!filled) found.weight_kg = 'Upiši bar jedan podatak ili preskoči ovaj korak.'
      if (filled && !consent && !form.get('body_consent')) found.body_consent = CONSENT_ERROR
      return collect(found)
    },
    async (form) => {
      await saveConsent(form)
      await updateProfile({ height_cm: parseNumber(form.get('height_cm')) })
      if (hasValues(form)) await saveMeasurement(measurementFrom(form, existing), existing?.id)
      await onNext()
    },
  )
  const valid = !numberError('height_cm', height) && !numberError('weight_kg', weight)
  const bmi = valid && height && weight ? bmiFrom(parseNumber(weight), parseNumber(height)) : null

  return (
    <form {...formProps}>
      <Title text="Od ovih brojeva merimo napredak. Upiši samo ono što znaš, ostalo možeš da dodaš kasnije.">
        Tvoje početno stanje
      </Title>
      <div className={styles.row}>
        <NumberField label="Visina" name="height_cm" suffix="cm" placeholder="npr. 175" value={height} onChange={(event) => setHeight(event.target.value)} error={errors.height_cm} />
        <NumberField label="Telesna masa" name="weight_kg" suffix="kg" placeholder="npr. 74" value={weight} onChange={(event) => setWeight(event.target.value)} error={errors.weight_kg} />
      </div>
      {bmi && (
        <div className={styles.bmi}>
          <strong>{formatNumber(bmi, 1)}</strong>
          <p>
            <b>Tvoj BMI, izračunat iz visine i mase</b>
            Orijentacioni broj. Ne razlikuje masti od mišića.
          </p>
        </div>
      )}
      <div>
        <h2>Sastav tela (nije obavezno)</h2>
        <p className={styles.hint}>Ako znaš svoj procenat masti ili mišićnu masu, upiši ih. Ako ne znaš, ostavi prazno.</p>
      </div>
      <div className={styles.row}>
        <NumberField label="Telesne masti" name="body_fat_pct" suffix="%" placeholder="npr. 28" defaultValue={toInput(existing?.body_fat_pct)} error={errors.body_fat_pct} />
        <NumberField label="Mišićna masa" name="muscle_mass_kg" suffix="kg" placeholder="npr. 48" defaultValue={toInput(existing?.muscle_mass_kg)} error={errors.muscle_mass_kg} />
      </div>
      {!consent && <BodyConsent error={errors.body_consent} />}
      <FormError>{error}</FormError>
      <div className={styles.actions}>
        <button type="button" className={styles.back} onClick={onBack}>Nazad</button>
        <button type="button" className={styles.skip} onClick={onSkip}>Preskoči za sada</button>
        <SubmitButton sending={sending} wide={false}>Dalje</SubmitButton>
      </div>
    </form>
  )
}

// ---------- 3. CILJ ----------

const START = [
  { value: 'self', title: 'Sam/a pravim plan', text: 'Biraš dane i vežbe, a trenera možeš da dodaš kasnije.' },
  { value: 'trainer', title: 'Želim trenera', text: 'Posle ovog koraka otvaramo listu trenera.' },
]

function Goal({ data, onBack, onLeave }) {
  const { profile } = data
  const [start, setStart] = useState('self')
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      goal: required(form.get('goal'), 'Izaberi glavni cilj.'),
      experience: required(form.get('experience'), 'Izaberi svoje iskustvo.'),
      days_per_week: required(form.get('days_per_week'), 'Izaberi broj treninga.'),
      place: required(form.get('place'), 'Izaberi gde treniraš.'),
    }),
    async (form) => {
      await updateProfile({
        goal: form.get('goal'),
        experience: form.get('experience'),
        days_per_week: Number(form.get('days_per_week')),
        place: form.get('place'),
      })
      onLeave(start === 'trainer' ? '/treneri' : '/moj-profil')
    },
  )
  return (
    <form {...formProps}>
      <Title text="Cilj možeš da promeniš kad god hoćeš.">Šta želiš da postigneš?</Title>
      <Choices single label="Glavni cilj" name="goal" options={GOAL_OPTIONS} selected={profile.goal} error={errors.goal} />
      <Choices single label="Tvoje iskustvo" name="experience" options={EXPERIENCE_OPTIONS} selected={profile.experience} error={errors.experience} />
      <Choices single label="Koliko puta nedeljno možeš da treniraš" name="days_per_week" options={DAYS_OPTIONS} selected={String(profile.days_per_week)} error={errors.days_per_week} />
      <Choices single label="Gde treniraš" name="place" options={PLACE_OPTIONS} selected={profile.place} error={errors.place} />
      <fieldset className={styles.start}>
        <legend>Kako želiš da počneš</legend>
        <div>
          {START.map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                name="start"
                value={option.value}
                checked={start === option.value}
                onChange={() => setStart(option.value)}
              />
              <strong>{option.title}</strong>
              {option.text}
            </label>
          ))}
        </div>
      </fieldset>
      <FormError>{error}</FormError>
      <div className={styles.actions}>
        <button type="button" className={styles.back} onClick={onBack}>Nazad</button>
        <SubmitButton sending={sending} wide={false}>
          {start === 'trainer' ? 'Završi i izaberi trenera' : 'Završi i otvori profil'}
        </SubmitButton>
      </div>
    </form>
  )
}
