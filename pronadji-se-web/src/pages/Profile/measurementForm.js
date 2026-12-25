// Pravila za upis merenja, zajednička za prvi unos i za prozor „Unesi nova merenja“.
import { grantBodyConsent } from '../../profileApi.js'
import { GIRTHS } from '../../body.js'
import { formatNumber, isoDate, parseNumber } from '../../format.js'

// Najmanja i najveća vrednost, iste kao na backendu
const LIMITS = {
  height_cm: [100, 250],
  weight_kg: [20, 400],
  body_fat_pct: [1, 80],
  body_water_pct: [1, 90],
  muscle_mass_kg: [1, 300],
  protein_kg: [0, 100],
  bone_mineral_kg: [0, 20],
  visceral_fat_level: [0, 60],
  body_score: [0, 100],
  ...Object.fromEntries(GIRTHS.map(({ field }) => [field, [10, 300]])),
}
const WHOLE = ['visceral_fat_level', 'body_score']
// Vaga pokazuje procente, a u bazi su kilogrami
const PERCENTS = { body_fat_pct: 'body_fat_kg', body_water_pct: 'body_water_kg' }
const SCALE_FIELDS = [
  'body_fat_pct', 'body_water_pct', 'muscle_mass_kg', 'protein_kg', 'bone_mineral_kg', ...WHOLE,
]
const VALUE_FIELDS = Object.keys(LIMITS).filter((field) => field !== 'height_cm')

export function numberError(field, text) {
  const value = parseNumber(text)
  if (value === null) return undefined
  const [min, max] = LIMITS[field]
  if (Number.isNaN(value) || value < min || value > max) return `Upiši broj od ${min} do ${max}.`
  if (WHOLE.includes(field) && !Number.isInteger(value)) return 'Upiši ceo broj.'
}

/** Greške po poljima. Proverava samo polja koja postoje u formi. */
export function measurementErrors(data) {
  const errors = {}
  for (const field of Object.keys(LIMITS)) {
    if (data.has(field)) errors[field] = numberError(field, data.get(field))
  }
  const weight = parseNumber(data.get('weight_kg'))
  const needsWeight = Object.keys(PERCENTS).some((field) => parseNumber(data.get(field)) !== null)
  if (needsWeight && weight === null) {
    errors.weight_kg = 'Za procente je potrebna i telesna masa.'
  }
  const muscle = parseNumber(data.get('muscle_mass_kg'))
  if (weight && muscle && !errors.muscle_mass_kg && muscle >= weight) {
    errors.muscle_mass_kg = 'Mora biti manje od telesne mase.'
  }
  return errors
}

export const hasValues = (data) => VALUE_FIELDS.some((field) => parseNumber(data.get(field)) !== null)

/** Vrednost za prikaz u polju: 84.5 -> „84,5“ */
export const toInput = (value) => (value === null || value === undefined ? '' : formatNumber(value, value % 1 ? undefined : 0))

/** Podaci za backend. existing: merenje koje se menja, ako postoji. */
export function measurementFrom(data, existing) {
  const result = { measured_on: data.get('measured_on') ?? isoDate() }
  const weight = parseNumber(data.get('weight_kg'))
  for (const field of VALUE_FIELDS) {
    if (!data.has(field)) continue
    const value = parseNumber(data.get(field))
    const kgField = PERCENTS[field]
    if (!kgField) {
      result[field] = value
    } else if (existing && value === existing[field] && weight === existing.weight_kg) {
      // Nije menjano: ne računamo ponovo, da se zbog zaokruživanja ne promeni
      result[kgField] = existing[kgField]
    } else {
      result[kgField] = value === null ? null : Math.round(weight * value) / 100
    }
  }
  const fromScale = SCALE_FIELDS.some((field) => parseNumber(data.get(field)) !== null)
  result.source = fromScale ? 'scale' : 'manual'
  return result
}

/** Ako je korisnik u formi dao saglasnost, čuva je pre upisa podataka. */
export async function saveConsent(data) {
  if (data.get('body_consent')) await grantBodyConsent()
}
