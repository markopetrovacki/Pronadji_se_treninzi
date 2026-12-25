import { useNavigate, useParams } from 'react-router'
import { longDay } from '../../dates.js'
import { getWorkout, updateWorkout } from '../../planApi.js'
import { useLoad } from '../../useLoad.js'
import PlanHead from '../Plan/PlanHead.jsx'
import Loading from '../Profile/Loading.jsx'
import TrainingEditor from '../Training/TrainingEditor.jsx'
import { formFrom } from '../Training/editorForm.js'
import training from '../Training/Trainings.module.css'

/** Izmena jednog zakazanog treninga. Šablon po kome je napravljen ostaje isti. */
export default function EditWorkout() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, error, reload } = useLoad(async () => {
    const workout = await getWorkout(id)
    return { workout, form: formFrom(workout, 'planned_') }
  }, id)
  if (!data) return <Loading error={error} onRetry={reload} />

  const { workout, form } = data
  const page = `/moj-plan/trening/${id}`
  const editable = ['planned', 'missed'].includes(workout.status)
  return (
    <>
      <title>Izmena treninga | Pronađi se</title>
      <PlanHead title="Izmena treninga" text={longDay(workout.scheduled_on)} back={{ to: page, label: 'Nazad' }} />
      <div className={training.content}>
        <div className="container">
          <div className={training.panel} style={{ display: 'block' }}>
            <p className={training.info}>
              {editable
                ? 'Menjaš samo ovaj trening. Ostali termini i šablon ostaju isti.'
                : 'Trening je već započet, pa plan ne može da se menja. Urađene serije ispravi u evidenciji.'}
            </p>
            <TrainingEditor
              initial={form}
              readOnly={!editable}
              saveLabel="Sačuvaj izmene"
              onSave={async (content) => {
                await updateWorkout(id, content)
                navigate(page, { replace: true })
              }}
              onCancel={() => navigate(page, { replace: true })}
            />
          </div>
        </div>
      </div>
    </>
  )
}
