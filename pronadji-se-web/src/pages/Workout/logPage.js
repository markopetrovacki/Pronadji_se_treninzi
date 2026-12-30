import { useSearchParams } from 'react-router'
import { usePhone } from '../../usePhone.js'

/** Evidencija treninga na stranici Moj plan treninga. view: 'nedelja' ili 'mesec' u kalendaru, template: otvoren u Mojim treninzima */
export const logPage = (workout, view, template) =>
  `/moj-plan/kalendar?${view ? `prikaz=${view}&` : ''}${template ? `sablon=${template}&` : ''}dan=${workout.scheduled_on}&trening=${workout.id}#evidencija`

/** Link do evidencije: na telefonu je to posebna stranica preko celog ekrana. */
export function useLogPage() {
  const phone = usePhone()
  const [params] = useSearchParams()
  return (workout) => (phone ? `/moj-plan/trening/${workout.id}` : logPage(workout, params.get('prikaz'), params.get('sablon')))
}
