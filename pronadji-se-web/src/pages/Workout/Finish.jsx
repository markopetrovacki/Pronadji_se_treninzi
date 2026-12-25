import { Checkbox, Choices, FormError, SubmitButton, TextArea } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect } from '../../components/form/validate.js'
import Icon from '../../components/Icon.jsx'
import { FEELING_OPTIONS, count, setCount } from '../../training.js'
import { allSets, isExerciseDone, isSetDone } from './log.js'
import styles from './Finish.module.css'

/** Kraj treninga: zbir, osećaj i napomena. minutes: trajanje, samo ako se trening radio danas */
export default function Finish({ workout, minutes, onFinish, onBack }) {
  const sets = allSets(workout)
  const done = sets.filter(isSetDone).length
  const left = sets.length - done
  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      as_planned: !done && !form.get('as_planned') ? 'Upiši bar jednu seriju ili označi ovo polje.' : undefined,
    }),
    (form) => onFinish({
      as_planned: !!form.get('as_planned'),
      feeling: form.get('feeling') || null,
      user_note: form.get('user_note').trim() || null,
    }),
  )

  return (
    <form {...formProps} className={styles.finish}>
      <span className={styles.check}><Icon name="kvacica-velika" /></span>
      <h2>{left ? 'Završavaš trening?' : 'Sve je upisano'}</h2>
      <p>
        {left
          ? `Još ${count(left, 'serija nije upisana', 'serije nisu upisane', 'serija nije upisano')}.`
          : 'Sve vežbe su upisane. Bravo!'}
      </p>
      <ul>
        {minutes && workout.started_at && <li><strong>{minutes}</strong>trajanje</li>}
        <li><strong>{workout.exercises.filter(isExerciseDone).length} / {workout.exercises.length}</strong>vežbe</li>
        <li><strong>{done} / {sets.length}</strong>serije</li>
      </ul>
      <div className={styles.card}>
        {left > 0 && (
          <Checkbox
            name="as_planned"
            label={done ? `I ostatak (${setCount(left)}) upiši kao što je planirano` : 'Uradio/la sam sve kao što je planirano'}
            error={errors.as_planned}
          />
        )}
        <Choices label="Kako je bilo?" name="feeling" options={FEELING_OPTIONS} single />
        <TextArea label="Napomena" name="user_note" maxLength={2000} rows={2} placeholder="Za sebe ili trenera" />
      </div>
      <FormError>{error}</FormError>
      <SubmitButton sending={sending}>Sačuvaj trening</SubmitButton>
      <button type="button" className="button button-outline" onClick={onBack}>Vrati se na unos</button>
    </form>
  )
}
