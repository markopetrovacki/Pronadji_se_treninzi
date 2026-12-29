import { useSearchParams } from 'react-router'
import { usePhone } from '../../usePhone.js'

/** Evidencija treninga na stranici Moj plan treninga. view: 'nedelja' ili 'mesec' u kalendaru */
export const logPage = (workout, view) =>
  `/moj-plan/kalendar?${view ? `prikaz=${view}&` : ''}dan=${workout.scheduled_on}&trening=${workout.id}#evidencija`

/** Link do evidencije: na telefonu je to posebna stranica preko celog ekrana. */
export function useLogPage() {
  const phone = usePhone()
  const [params] = useSearchParams()
  return (workout) => (phone ? `/moj-plan/trening/${workout.id}` : logPage(workout, params.get('prikaz')))
}
