import { Link, useNavigate, useParams } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { longDay } from '../../dates.js'
import { clientPlan } from '../../planApi.js'
import { getClient } from '../../trainerApi.js'
import { fullName } from '../../trainers.js'
import { isUnstarted } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import TrainingEditor from '../Training/TrainingEditor.jsx'
import { formFrom } from '../Training/editorForm.js'
import training from '../Training/Trainings.module.css'
import { NoClient } from './ClientPage.jsx'
import panel from './Panel.module.css'

/** Trener menja vežbe u jednom treningu klijenta. */
export default function ClientWorkout() {
  const { id, workoutId } = useParams()
  const navigate = useNavigate()
  const calls = clientPlan(id)
  const { data, error, reload } = useLoad(async () => {
    try {
      const [client, workout] = await Promise.all([getClient(id), calls.getWorkout(workoutId)])
      return { client, workout, form: formFrom(workout, 'planned_') }
    } catch (problem) {
      if (problem.status === 404) return { client: null }
      throw problem
    }
  }, `${id}-${workoutId}`)
  if (!data) return <Loading error={error} onRetry={reload} />
  if (!data.client) return <NoClient />

  const { client, workout, form } = data
  const page = `/trener/klijenti/${id}`
  const editable = isUnstarted(workout) && (workout.plan_id || workout.by_trainer)
  return (
    <div className={panel.page}>
      <title>Izmena treninga klijenta | Pronađi se</title>
      <div className="container">
        <Link to={page} className={panel.link} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><Icon name="levo" />{fullName(client)}</Link>
        <div className={panel.head}>
          <div>
            <h1>Izmena treninga</h1>
            <p>{longDay(workout.scheduled_on)}</p>
          </div>
        </div>
        <div className={training.panel} style={{ display: 'block' }}>
          <p className={training.info}>
            {editable
              ? `Menjaš samo ovaj trening. ${client.first_name} dobija obaveštenje da je plan izmenjen.`
              : 'Ovaj trening je započet ili ga je klijent dodao van plana, pa možeš samo da ga pogledaš.'}
          </p>
          <TrainingEditor
            initial={form}
            readOnly={!editable}
            saveLabel="Sačuvaj izmene"
            onSave={async (content) => {
              await calls.updateWorkout(workoutId, content)
              navigate(page, { replace: true })
            }}
            onCancel={() => navigate(page, { replace: true })}
          />
        </div>
      </div>
    </div>
  )
}
