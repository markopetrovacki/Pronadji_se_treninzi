import { GOAL_OPTIONS } from '../../body.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError, SelectField, SubmitButton, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Modal from '../../components/Modal.jsx'
import { addDays, today } from '../../dates.js'
import { deletePlan, ownPlan } from '../../planApi.js'
import modal from '../Profile/MeasurementModal.module.css'
import styles from './PlanForms.module.css'

/** Nov plan, ili izmena, završetak i brisanje postojećeg. calls: čiji je plan */
export default function PlanModal({ plan, calls = ownPlan, onClose, onSaved }) {
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      name: required(form.get('name'), 'Upiši naziv plana.'),
      starts_on: required(form.get('starts_on'), 'Izaberi početak.'),
      ends_on: form.get('ends_on') && form.get('ends_on') < form.get('starts_on')
        ? 'Kraj ne može biti pre početka.' : undefined,
    }),
    async (form) => {
      await calls.savePlan({
        name: form.get('name').trim(),
        goal: form.get('goal') || null,
        starts_on: form.get('starts_on'),
        ends_on: form.get('ends_on') || null,
      }, plan?.id)
      await onSaved()
    },
  )

  return (
    <Modal
      title={plan ? 'Izmeni plan' : 'Napravi plan'}
      text={plan
        ? 'Plan je okvir: naziv, cilj i period. Treninzi koje zakažeš u tom periodu pripadaju njemu.'
        : 'Prvo zadaj okvir, a zatim u kalendar dodaj treninge.'}
      onClose={onClose}
    >
      <form {...formProps} className={modal.form}>
        <TextField label="Naziv plana" name="name" maxLength={120} placeholder="npr. Snaga i kondicija" defaultValue={plan?.name} error={errors.name} />
        <SelectField label="Cilj (nije obavezno)" name="goal" placeholder="Izaberi cilj" options={GOAL_OPTIONS} defaultValue={plan?.goal ?? ''} />
        <div className={modal.grid}>
          <TextField label="Početak" name="starts_on" type="date" defaultValue={plan?.starts_on ?? today()} error={errors.starts_on} />
          <TextField label="Kraj" name="ends_on" type="date" defaultValue={plan ? plan.ends_on ?? '' : addDays(today(), 55)} help="Ostavi prazno za plan bez kraja." error={errors.ends_on} />
        </div>
        <FormError>{error}</FormError>
        <div className={modal.actions}>
          <button type="button" className={modal.cancel} onClick={onClose}>Otkaži</button>
          <SubmitButton sending={sending} wide={false}>{plan ? 'Sačuvaj' : 'Napravi plan'}</SubmitButton>
        </div>
        {plan && (
          <div className={styles.danger}>
            <ConfirmButton
              question="Budući treninzi iz plana se brišu iz kalendara, a urađeni ostaju."
              confirm="Završi plan"
              onConfirm={async () => { await calls.savePlan({ status: 'finished' }, plan.id); await onSaved() }}
            >
              Završi plan
            </ConfirmButton>
            {calls === ownPlan && <ConfirmButton
              question="Brišu se plan i svi nezapočeti treninzi iz njega. Urađeni ostaju."
              confirm="Obriši plan"
              onConfirm={async () => { await deletePlan(plan.id); await onSaved() }}
            >
              Obriši plan
            </ConfirmButton>}
          </div>
        )}
      </form>
    </Modal>
  )
}
