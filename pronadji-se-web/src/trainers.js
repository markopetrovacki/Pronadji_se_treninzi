// Nazivi i pravila za trenere i saradnju. Vrednosti su iste kao na backendu.
import { count } from './training.js'

export const AVAILABILITY = {
  open: 'Prima klijente',
  limited: 'Ograničeni termini',
  full: 'Trenutno popunjeno',
}
export const MODES = { in_person: 'Uživo', online: 'Online' }

/** Šta korisnik može da podeli sa trenerom, tek kada saradnja počne */
export const SCOPES = {
  weight_height: 'Telesna masa i visina',
  body_composition: 'Procenat masti i mišića',
  measurements: 'Obimi i istorija merenja',
  phone: 'Broj telefona',
}
/** Za ove podatke je potrebna i saglasnost za telesne podatke */
export const BODY_SCOPES = ['weight_height', 'body_composition', 'measurements']

// Oblasti koje imaju svoju boju na sajtu; ostale su bez tačke
export const AREA_COLORS = {
  Snaga: 'var(--blue)',
  'Kućni trening': 'var(--green)',
  'Street workout': 'var(--violet)',
  Trčanje: 'var(--gold)',
}

export const fullName = (person) => `${person.first_name} ${person.last_name}`.trim()
export const initialsOf = (name) =>
  name.split(' ').filter(Boolean).map((word) => word[0]).slice(0, 2).join('').toUpperCase()

/** Pozadina kartice; ista za istog trenera na svim stranicama */
const COLORS = ['#f1edf8', '#e3f1fc', '#fce9ec', '#fdf0d0', '#e1f6e6']
export const colorOf = (id) => COLORS[id % COLORS.length]

/** uživo i online */
export const modesText = (trainer) =>
  [trainer.works_in_person && 'uživo', trainer.works_online && 'online'].filter(Boolean).join(' i ')

export const years = (number) => count(number, 'godina', 'godine', 'godina')
export const yearsOf = (trainer) =>
  trainer.training_since === null ? null : Math.max(new Date().getFullYear() - trainer.training_since, 0)
export const experienceText = (trainer) => {
  const number = yearsOf(trainer)
  return number === null ? '' : number === 0 ? 'manje od godinu dana' : years(number)
}

/** Gde je korisnik sa ovim trenerom, iz liste njegovih zahteva */
export function relationTo(trainerId, requests) {
  const active = requests.find((item) => item.status === 'accepted' && !item.collaboration_ended_at)
  if (active) return active.trainer_id === trainerId ? 'mine' : 'other'
  const waiting = requests.some((item) => item.trainer_id === trainerId && item.status === 'pending')
  return waiting ? 'pending' : 'none'
}
