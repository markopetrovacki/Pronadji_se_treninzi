import { savePark } from '../../adminApi.js'
import { getCities } from '../../authApi.js'
import { Choices, FormError, SelectField, SubmitButton, TextArea, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { getEquipment } from '../../parksApi.js'
import { useLoad } from '../../useLoad.js'
import { SURFACES, placeOf, readLocation } from '../Parks/parks.js'
import form from '../Profile/MeasurementModal.module.css'

const LIGHT = [['', 'Nije poznato'], ['yes', 'Ima'], ['no', 'Nema']].map(([value, label]) => ({ value, label }))

/** Izmena parka, ili nov park ako je park null. */
export default function ParkModal({ park, onClose, onSaved }) {
  const { data, error, reload } = useLoad(async () => {
    const [cities, equipment] = await Promise.all([getCities(), getEquipment()])
    return { cities: cities.toSorted((a, b) => a.name.localeCompare(b.name, 'sr-Latn')), equipment }
  }, 'park')
  return (
    <Modal title={park ? 'Izmeni park' : 'Dodaj park'} text={park ? undefined : 'Park koji ti dodaš je odmah javan.'} onClose={onClose}>
      {data ? <Form park={park} {...data} onClose={onClose} onSaved={onSaved} /> : (
        <p role="status">{error || 'Učitavam...'} {error && <button type="button" className="button button-outline" onClick={reload}>Pokušaj ponovo</button>}</p>
      )}
    </Modal>
  )
}

function Form({ park, cities, equipment, onClose, onSaved }) {
  const text = (data, name) => data.get(name).trim() || null
  const { formProps, errors, error, sending } = useSubmit(
    (data) => {
      const place = data.get('place').trim()
      return collect({
        name: required(data.get('name'), 'Upiši naziv parka.'),
        city_id: required(data.get('city_id'), 'Izaberi grad.'),
        place: !place || readLocation(place).latitude ? undefined
          : 'Ovde nema koordinata. Otvori mesto u Google mapama i kopiraj ceo link iz adrese.',
      })
    },
    async (data) => {
      const { latitude, longitude } = readLocation(data.get('place'))
      await savePark(park?.id, {
        name: data.get('name').trim(),
        city_id: Number(data.get('city_id')),
        address: text(data, 'address'),
        latitude,
        longitude,
        surface: data.get('surface') || null,
        has_lighting: { yes: true, no: false }[data.get('light')] ?? null,
        description: text(data, 'description'),
        equipment_ids: data.getAll('equipment').map(Number),
      })
      await onSaved()
    },
  )
  // Podloga koju je neko ranije upisao drugačije ostaje u listi, da se ne izgubi
  const surfaces = [...new Set([...SURFACES, park?.surface].filter(Boolean))]
  return (
    <form {...formProps} className={form.form}>
      <div className={form.grid}>
        <TextField label="Naziv parka" name="name" maxLength={160} defaultValue={park?.name ?? ''} error={errors.name} />
        <SelectField label="Grad" name="city_id" placeholder="Izaberi grad" options={cities.map((city) => ({ value: city.id, label: city.name }))} defaultValue={cities.find((city) => city.name === park?.city)?.id ?? ''} error={errors.city_id} />
      </div>
      <TextField label="Adresa" name="address" maxLength={200} placeholder="npr. Limanski park, Novi Sad" defaultValue={park ? placeOf(park) : ''} error={errors.address} />
      <TextField label="Tačna lokacija" name="place" maxLength={2000} placeholder="Google Maps link ili 45.2396, 19.8335" defaultValue={park?.latitude != null && park.longitude != null ? `${park.latitude.toFixed(6)}, ${park.longitude.toFixed(6)}` : ''} help="Bez nje se park vidi samo u tabeli, a ne i na mapi." error={errors.place} />
      <Choices label="Oprema u parku" name="equipment" options={equipment.map((item) => ({ value: item.id, label: item.name }))} selected={equipment.filter((item) => park?.equipment.includes(item.name)).map((item) => item.id)} />
      <SelectField label="Podloga" name="surface" placeholder="Nije izabrano" options={surfaces.map((value) => ({ value, label: value }))} defaultValue={park?.surface ?? ''} />
      <Choices single label="Osvetljenje" name="light" options={LIGHT} selected={{ true: 'yes', false: 'no' }[park?.has_lighting] ?? ''} />
      <TextArea label="Opis" name="description" rows={4} maxLength={3000} defaultValue={park?.description ?? ''} error={errors.description} />
      <FormError>{error}</FormError>
      <div className={form.actions}>
        <button type="button" className={form.cancel} onClick={onClose}>Otkaži</button>
        <SubmitButton sending={sending} wide={false}>Sačuvaj</SubmitButton>
      </div>
    </form>
  )
}
