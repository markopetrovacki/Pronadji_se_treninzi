import { useNavigate } from 'react-router'
import Modal from '../../components/Modal.jsx'
import { Choices, FormError, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import { DAY_SHORT, today } from '../../dates.js'
import { getPlans, savePlan, startRunningPlan } from '../../planApi.js'
import { useLoad } from '../../useLoad.js'
import styles from './Running.module.css'

const DAYS = DAY_SHORT.map((label, index) => ({ value: String(index + 1), label }))

/** Početak i tri dana u nedelji, pa svih 24 treninga ide u kalendar. */
export default function RunningPlanModal({ onClose }) {
  const navigate = useNavigate()
  const { data, error: loadError } = useLoad(getPlans, 'planovi')
  const active = data?.find((plan) => plan.status === 'active')
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      starts_on: !form.get('starts_on') || form.get('starts_on') < today() ? 'Izaberi današnji ili neki naredni dan.' : undefined,
      weekdays: form.getAll('weekdays').length !== 3 ? 'Izaberi tačno tri dana.' : undefined,
    }),
    async (form) => {
      if (active) await savePlan({ status: 'finished' }, active.id)
      await startRunningPlan({ starts_on: form.get('starts_on'), weekdays: form.getAll('weekdays').map(Number) })
      navigate(`/moj-plan/kalendar?dan=${form.get('starts_on')}`)
    },
  )
  return (
    <Modal title="Od kauča do 5 km" text="8 nedelja, tri treninga nedeljno. Svi treninzi se sami upisuju u kalendar." onClose={onClose}>
      <form {...formProps} className={styles.form}>
        <TextField label="Početak" name="starts_on" type="date" min={today()} defaultValue={today()} error={errors.starts_on} />
        <Choices label="Dani treninga" name="weekdays" options={DAYS} selected={['1', '3', '6']} help="Najbolje je da između treninga bude bar jedan dan odmora." error={errors.weekdays} />
        <p>Pauza između serija je hodanje. Kad odbrojavanje stigne do nule, ponovo trči. Ako imaš povredu ili bolest, prvo pitaj lekara.</p>
        {active && (
          <p className={styles.warning}>
            Trenutni plan „{active.name}“ se završava kada dodaš ovaj: njegovi budući treninzi se brišu iz kalendara, a urađeni ostaju.
          </p>
        )}
        <FormError>{error || loadError}</FormError>
        <SubmitButton sending={sending || !data}>{sending || data ? 'Dodaj plan' : 'Učitavam...'}</SubmitButton>
      </form>
    </Modal>
  )
}
