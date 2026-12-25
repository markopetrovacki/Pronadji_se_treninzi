import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { addDays, longDay, mondayOf, shortDay, today } from '../../dates.js'
import {
  addSet, clearSet, deleteWorkout, finishWorkout, getPrevious, getWorkout, getWorkouts, moveWorkout,
  saveSet, startWorkout,
} from '../../planApi.js'
import {
  FEELINGS, SET_FIELDS, STATUSES, clock, describe, exerciseCount, isDone, planText, toText,
} from '../../training.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import MoveModal from '../Plan/MoveModal.jsx'
import Loading from '../Profile/Loading.jsx'
import Finish from './Finish.jsx'
import PhoneLog from './PhoneLog.jsx'
import { RestBar } from './Rest.jsx'
import WideLog from './WideLog.jsx'
import WeekStrip from './WeekStrip.jsx'
import { allSets, isSetDone, nextSet } from './log.js'
import { useRest } from './useRest.js'
import styles from './Workout.module.css'

/** key: prelazak na drugi trening kreće od početka */
export default function Workout() {
  const { id } = useParams()
  return <Log key={id} id={Number(id)} />
}

/** Evidencija jednog treninga: upis serija, pauza i završetak. */
function Log({ id }) {
  const navigate = useNavigate()
  const phone = usePhone()
  const rest = useRest(id)
  const [open, setOpen] = useState(null) // null | 'finish' | 'move'
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const running = useRef(false)
  const { data, error: loadError, reload, setData } = useLoad(async () => {
    const [workout, previous] = await Promise.all([getWorkout(id), getPrevious(id)])
    return { workout, previous }
  }, id)
  const day = data?.workout.scheduled_on
  const { data: week, reload: reloadWeek } = useLoad(
    async () => (day ? getWorkouts(mondayOf(day), addDays(mondayOf(day), 6)) : null), day ?? '')

  if (!data) return <Loading error={loadError} onRetry={reload} />

  const { workout, previous } = data
  const now = today()
  const later = day > now
  const sets = allSets(workout)
  const done = sets.filter(isSetDone).length
  const finished = isDone(workout)
  const planned = ['planned', 'missed'].includes(workout.status)
  // Vreme i pauza imaju smisla samo dok se trening zaista radi
  const live = day === now && !finished

  /** Jedan poziv u jednom trenutku; vraća izmenjen trening ili undefined ako nije uspelo. */
  const run = async (action) => {
    if (running.current) return undefined
    running.current = true
    setBusy(true)
    setError('')
    try {
      const saved = await action()
      setData({ workout: saved, previous })
      reloadWeek()
      return saved
    } catch (problem) {
      setError(problem.message)
      return undefined
    } finally {
      running.current = false
      setBusy(false)
    }
  }

  /** set je null kada se upisuje dodatna serija. */
  const log = async (item, set, values) => {
    if (live) rest.prepare()
    const saved = await run(() => (set ? saveSet(id, set.id, values) : addSet(id, item.id, values)))
    if (!saved) return false
    const isNew = !set || !isSetDone(set)
    if (live && isNew && item.rest_seconds && nextSet(saved, item.id)) {
      const [main] = SET_FIELDS[item.exercise.measure]
      const number = set ? item.sets.indexOf(set) + 1 : item.sets.length + 1
      rest.start(item.rest_seconds, `Serija ${number} je upisana: ${toText(main, values[main.name])} ${main.unit}`)
    }
    return true
  }
  const clear = (set) => run(() => clearSet(id, set.id))
  const finish = async (values) => {
    // Greška se prikazuje u samoj formi
    const saved = await finishWorkout(id, values)
    rest.stop()
    setData({ workout: saved, previous })
    reloadWeek()
    setOpen(null)
    window.scrollTo(0, 0)
  }
  const askFinish = () => {
    setOpen('finish')
    if (phone) window.scrollTo(0, 0)
  }
  const remove = async () => {
    await deleteWorkout(id)
    navigate(`/moj-plan?dan=${day}`)
  }

  const shared = { workout, previous, busy, locked: later, onLog: log, onClear: clear }
  const finishForm = (
    <Finish workout={workout} minutes={live && <Elapsed workout={workout} minutes />} onFinish={finish} onBack={() => setOpen(null)} />
  )
  const moveModal = open === 'move' && (
    <MoveModal
      workout={workout}
      onClose={() => setOpen(null)}
      onSaved={(saved) => { setData({ workout: saved, previous }); setOpen(null) }}
    />
  )
  const manage = (
    <>
      {planned && <Link to={`/moj-plan/trening/${id}/izmena`} className="button button-outline">Izmeni trening</Link>}
      {planned && <button type="button" className="button button-outline" onClick={() => setOpen('move')}>Premesti dan</button>}
      {later && (
        <button type="button" className="button button-green" disabled={busy} onClick={() => run(() => moveWorkout(id, { scheduled_on: now, scheduled_time: workout.scheduled_time }))}>
          Radim ga danas
        </button>
      )}
    </>
  )
  const notes = (
    <>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {workout.status === 'missed' && !done && (
        <div className={styles.missed}>
          <div>
            <strong>Ovaj trening nije odrađen</strong>
            <p>Ako jesi trenirao/la, samo upiši serije ispod. Ako nisi, prebaci ga na drugi dan.</p>
          </div>
          <button type="button" className="button button-outline" onClick={() => setOpen('move')}>Prebaci na drugi dan</button>
        </div>
      )}
      {later && <p className={styles.info}>Trening je na rasporedu {shortDay(day)} Serije možeš da upišeš kada dođe taj dan.</p>}
      {finished && (workout.feeling || workout.user_note) && (
        <p className={styles.info}>
          {[workout.feeling && `Kako je bilo: ${FEELINGS[workout.feeling].toLowerCase()}`, workout.user_note].filter(Boolean).join(' · ')}
        </p>
      )}
    </>
  )

  if (phone) {
    return (
      <>
        <title>{`${workout.name} | Pronađi se`}</title>
        <div className={styles.bar}>
          <Link to={`/moj-plan?dan=${day}`} aria-label="Nazad na plan"><Icon name="nazad-bela" /></Link>
          <div>
            <h1>{workout.name}</h1>
            <p>{longDay(day)}</p>
          </div>
          {live && workout.started_at ? <Elapsed workout={workout} /> : <span className={styles.time}>{STATUSES[workout.status]}</span>}
        </div>
        {open === 'finish' ? finishForm : (
          <PhoneLog
            {...shared}
            rest={rest}
            notes={notes}
            footer={(
              <>
                {!later && !finished && (
                  <button type="button" className={`button ${done === sets.length ? 'button-coral' : 'button-outline'}`} onClick={askFinish}>Završi trening</button>
                )}
                {manage}
                <ConfirmButton question="Trening i sve upisano se trajno brišu." onConfirm={remove}>Obriši trening</ConfirmButton>
              </>
            )}
          />
        )}
        {moveModal}
      </>
    )
  }

  const next = nextSet(workout)
  return (
    <div className={styles.page}>
      <title>{`${workout.name} | Pronađi se`}</title>
      <div className="container">
        <Link to={`/moj-plan?dan=${day}`} className={styles.back}><Icon name="levo" />Nazad na plan</Link>
        <div className={styles.card}>
          <WeekStrip day={day} current={id} workouts={week ?? []} />
          <div className={styles.head}>
            <div>
              <p className={styles.date}>{longDay(day)}</p>
              <h1>{workout.name}<span className={styles[workout.status]}>{live && !planned ? 'Danas · u toku' : STATUSES[workout.status]}</span></h1>
              <ul>
                {[...describe(workout), exerciseCount(workout.exercises.length)].map((tag) => <li key={tag}>{tag}</li>)}
              </ul>
            </div>
            <div className={styles.actions}>
              {manage}
              {live && planned && (
                <button type="button" className="button button-purple" disabled={busy} onClick={() => run(() => startWorkout(id))}>Započni trening</button>
              )}
              {!later && !finished && (
                <button type="button" className="button button-green" onClick={askFinish}>Označi kao završen</button>
              )}
            </div>
          </div>
          {notes}
          {!later && (
            <div className={styles.progress}>
              {live && workout.started_at && <Elapsed workout={workout} />}
              <div aria-hidden="true"><span style={{ width: `${(done / sets.length) * 100}%` }} /></div>
              <p>
                {done} od {sets.length} serija upisano
                {next && ` · sledeća: ${next.item.exercise.name}, serija ${next.index + 1}`}
              </p>
            </div>
          )}
          <WideLog {...shared} active={later || finished ? null : next?.item.id} />
          <div className={styles.bottom}>
            <ConfirmButton question="Trening i sve upisano se trajno brišu." onConfirm={remove}>Obriši trening</ConfirmButton>
            {!later && <p>Upiši broj ili koristi − / + za svaku seriju</p>}
          </div>
        </div>
      </div>
      {rest.rest && <RestBar rest={rest} next={next && `${next.item.exercise.name} · ${planText(next.item.exercise.measure, next.item.sets, 'planned_')}`} />}
      {open === 'finish' && <Modal title="Završi trening" onClose={() => setOpen(null)}>{finishForm}</Modal>}
      {moveModal}
    </div>
  )
}

/** Vreme od početka treninga; osvežava se svake sekunde. */
function Elapsed({ workout, minutes }) {
  const seconds = () => Math.max(0, Math.floor((Date.now() - new Date(workout.started_at)) / 1000))
  const [value, setValue] = useState(seconds)
  useEffect(() => {
    const timer = setInterval(() => setValue(seconds()), 1000)
    return () => clearInterval(timer)
  }, [workout.started_at])
  if (!workout.started_at) return null
  if (minutes) return `${Math.max(1, Math.round(value / 60))} min`
  return <span className={styles.time} role="timer" aria-label="Trajanje treninga">{clock(value)}</span>
}
