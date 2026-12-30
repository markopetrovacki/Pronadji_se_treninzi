import { DAYS_OPTIONS, EXPERIENCE_OPTIONS, PLACE_OPTIONS, SEX_OPTIONS } from '../../body.js'
import ProfilePhoto from '../../components/ProfilePhoto.jsx'
import Modal from '../../components/Modal.jsx'
import {
  Choices, FormError, NumberField, SelectField, SubmitButton, TextField,
} from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import { parseNumber } from '../../format.js'
import { updateProfile } from '../../profileApi.js'
import { cityOptions, latestBirthDate, personalErrors, personalFrom } from './personalForm.js'
import { numberError, toInput } from './measurementForm.js'
import styles from './MeasurementModal.module.css'

const usernameError = (value) => {
  if (value.trim() && !/^[A-Za-z0-9._]{3,40}$/.test(value.trim())) {
    return 'Od 3 do 40 znakova: slova bez kvačica, brojevi, tačka ili donja crta.'
  }
}

export default function EditProfileModal({ data, onClose, onSaved }) {
  const { profile, cities } = data
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      first_name: required(form.get('first_name'), 'Upiši ime.'),
      last_name: required(form.get('last_name'), 'Upiši prezime.'),
      username: usernameError(form.get('username')),
      height_cm: numberError('height_cm', form.get('height_cm')),
      ...personalErrors(form),
    }),
    async (form) => {
      await updateProfile({
        ...personalFrom(form),
        first_name: form.get('first_name').trim(),
        last_name: form.get('last_name').trim(),
        username: form.get('username').trim() || null,
        height_cm: parseNumber(form.get('height_cm')),
        experience: form.get('experience'),
        days_per_week: Number(form.get('days_per_week')) || profile.days_per_week,
        place: form.get('place'),
      })
      await onSaved()
    },
  )

  return (
    <Modal title="Izmeni profil" onClose={onClose}>
      <div style={{ marginBottom: 24 }}>
        <ProfilePhoto help="Nije obavezno. Vide je treneri sa kojima sarađuješ ili kojima pošalješ zahtev, a ako imaš objavljen trenerski profil, i svi posetioci." />
      </div>
      <form {...formProps} className={styles.form}>
        <div className={styles.grid}>
          <TextField label="Ime" name="first_name" autoComplete="given-name" maxLength={80} defaultValue={profile.first_name} error={errors.first_name} />
          <TextField label="Prezime" name="last_name" autoComplete="family-name" maxLength={80} defaultValue={profile.last_name} error={errors.last_name} />
          <TextField label="Korisničko ime" name="username" autoCapitalize="none" maxLength={40} placeholder="npr. ana.trenira" defaultValue={profile.username ?? ''} error={errors.username} />
          <TextField label="Datum rođenja" name="birth_date" type="date" autoComplete="bday" max={latestBirthDate()} defaultValue={profile.birth_date ?? ''} error={errors.birth_date} />
          <SelectField label="Grad" name="city_id" placeholder="Izaberi grad" options={cityOptions(cities)} defaultValue={profile.city_id ?? ''} error={errors.city_id} />
          <NumberField label="Visina" name="height_cm" suffix="cm" placeholder="npr. 175" defaultValue={toInput(profile.height_cm)} error={errors.height_cm} />
          <TextField label="Telefon" name="phone" type="tel" autoComplete="tel" maxLength={29} placeholder="+381" defaultValue={profile.phone ?? ''} help="Vidi ga samo trener koga izabereš, i to ako mu dozvoliš." error={errors.phone} />
        </div>
        <Choices single label="Pol" name="figure" options={SEX_OPTIONS} selected={profile.figure} />
        <Choices single label="Tvoje iskustvo" name="experience" options={EXPERIENCE_OPTIONS} selected={profile.experience} />
        <Choices single label="Koliko puta nedeljno možeš da treniraš" name="days_per_week" options={DAYS_OPTIONS} selected={String(profile.days_per_week)} />
        <Choices single label="Gde treniraš" name="place" options={PLACE_OPTIONS} selected={profile.place} />
        <FormError>{error}</FormError>
        <div className={styles.actions}>
          <button type="button" className={styles.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>Sačuvaj</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
