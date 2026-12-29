import { useState } from 'react'
import WeekBars from '../../components/WeekBars.jsx'
import { DAY_SHORT, longDay, mondayOf, monthShort, sinceDay, tinyDate, today } from '../../dates.js'
import { formatNumber } from '../../format.js'
import { getStats } from '../../planApi.js'
import { count, dayCount, duration, short, workoutCount } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import PlanSection from './PlanSection.jsx'
import TrendLine from './TrendLine.jsx'
import styles from './TrainingStats.module.css'

const PERIODS = [[4, '4 nedelje', 'Poslednje 4 nedelje'], [8, '8 nedelja', 'Poslednjih 8 nedelja'], [26, '6 meseci', 'Poslednjih 6 meseci'], [52, 'Godina', 'Poslednja godina']]
const RADIUS = 70
const LENGTH = 2 * Math.PI * RADIUS
const DAYS = { done: 'trening', missed: 'propušten trening', planned: 'planiran trening', rest: 'odmor' }
const weekCount = (number) => count(number, 'nedelja', 'nedelje', 'nedelja')
const sum = (weeks, name) => weeks.reduce((all, week) => all + week[name], 0)
const hours = (minutes) => formatNumber(minutes / 60)

/** „Statistika i napredak“: dugoročni pregled treninga. */
export default function TrainingStats({ version, id }) {
  const [period, setPeriod] = useState(8)
  const { data, error } = useLoad(() => getStats(period), `${period}-${version}`)
  // Dok stiže novi period, tekst odgovara grafikonu koji se još vidi
  const text = PERIODS.find(([value]) => value === data?.weeks.length)?.[2] ?? ''

  return (
    <PlanSection
      id={id}
      white
      title="Statistika i napredak"
      text="Dugoročni pregled tvojih treninga."
      action={(
        <div className={styles.periods} role="group" aria-label="Period">
          {PERIODS.map(([value, label]) => <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>{label}</button>)}
        </div>
      )}
    >
      <div className={`container ${styles.cards}`}>
        {error && <p className={styles.error} role="alert">{error}</p>}
        {data && (
          <>
            <section className={styles.bars}>
              <Head title="Treninzi po nedeljama" text={`Planirano i odrađeno · ${text.toLowerCase()}`}>
                <ul className={styles.legend}><li className={styles.planned}>Planirano</li><li className={styles.done}>Odrađeno</li></ul>
              </Head>
              <WeekBars weeks={data.weeks.map((week) => ({ ...week, start: week.starts_on }))} current={mondayOf(today())} />
            </section>
            <Ratio weeks={data.weeks} text={text} />
            <Time weeks={data.weeks} text={text} />
            <Weights exercises={data.weights} />
            <Streak streak={data.streak} days={data.days} />
          </>
        )}
      </div>
    </PlanSection>
  )
}

function Head({ title, text, children }) {
  return (
    <div className={styles.head}>
      <div><h3>{title}</h3><p>{text}</p></div>
      {children}
    </div>
  )
}

/** Budući treninzi se ne računaju, da tekuća nedelja ne kvari procenat. */
function Ratio({ weeks, text }) {
  const [done, missed] = [sum(weeks, 'done'), sum(weeks, 'missed')]
  const share = done + missed ? done / (done + missed) : 0
  return (
    <section className={styles.ratio}>
      <Head title="Planirano i odrađeno" text={text} />
      <div className={styles.ring}>
        <svg viewBox="0 0 170 170" aria-hidden="true">
          <circle cx="85" cy="85" r={RADIUS} className={missed ? styles.missedRing : undefined} />
          {share > 0 && <circle cx="85" cy="85" r={RADIUS} className={styles.doneRing} strokeDasharray={`${LENGTH * share} ${LENGTH}`} />}
        </svg>
        <p><strong>{done + missed ? `${Math.round(share * 100)} %` : '–'}</strong>realizacija</p>
      </div>
      <dl>
        <div className={styles.done}><dt>Odrađeno</dt><dd>{workoutCount(done)}</dd></div>
        <div className={styles.missed}><dt>Propušteno</dt><dd>{workoutCount(missed)}</dd></div>
      </dl>
    </section>
  )
}

function Time({ weeks, text }) {
  const minutes = sum(weeks, 'minutes')
  return (
    <section className={styles.half}>
      <Head title="Vreme u treningu" text={`Sati nedeljno · ${text.toLowerCase()}, po proceni trajanja`} />
      {minutes ? (
        <TrendLine
          label="Vreme u treningu"
          points={weeks.map((week) => ({
            key: week.starts_on,
            label: tinyDate(week.starts_on),
            value: week.minutes / 60,
            title: `nedelja od ${tinyDate(week.starts_on)} ${duration(week.minutes)}`,
          }))}
          text={(value) => `${value} h`}
          last={`${hours(weeks.at(-1).minutes)} h`}
          every={Math.ceil(weeks.length / 8)}
        />
      ) : <p className={styles.nothing}>Vreme se računa kada završiš trening koji ima upisano trajanje.</p>}
    </section>
  )
}

function Weights({ exercises }) {
  const [chosen, setChosen] = useState(null)
  const exercise = exercises.find((item) => item.exercise_id === chosen) ?? exercises[0]
  const last = exercise?.months.findLast((item) => item.weight_kg !== null)
  return (
    <section className={`${styles.half} ${styles.weights}`}>
      <Head title="Napredak u težinama" text="Najveća radna težina po mesecu (kg)" />
      {exercise ? (
        <>
          <div className={styles.exercises} role="group" aria-label="Vežba">
            {exercises.map((item) => <button key={item.exercise_id} type="button" aria-pressed={item === exercise} onClick={() => setChosen(item.exercise_id)}>{item.name}</button>)}
          </div>
          <TrendLine
            label={exercise.name}
            points={exercise.months.map(({ month, weight_kg }) => ({
              key: month, label: monthShort(month), value: weight_kg, title: weight_kg !== null ? `${monthShort(month)} ${short(weight_kg)} kg` : '',
            }))}
            text={String}
            last={`${short(last.weight_kg)} kg`}
          />
        </>
      ) : <p className={styles.nothing}>Kada uz serije upisuješ i težinu, ovde vidiš kako raste.</p>}
    </section>
  )
}

/** Svaki kvadrat je jedan dan, poslednjih 12 nedelja. */
function Streak({ streak, days }) {
  const totals = { done: 0, missed: 0 }
  days.forEach((item) => { if (item.status in totals) totals[item.status] += 1 })
  const all = totals.done + totals.missed
  const left = streak.record - streak.weeks + 1
  const [number, ...words] = weekCount(streak.weeks).split(' ')
  return (
    <section className={styles.streak}>
      <Head title="Kontinuitet treniranja" text="Svaki kvadrat je jedan dan · poslednjih 12 nedelja">
        <ul className={styles.legend}><li className={styles.done}>Trening</li><li className={styles.missed}>Propušten</li><li className={styles.next}>Planiran</li><li>Odmor</li></ul>
      </Head>
      <div className={styles.map}>
        <div className={styles.grid} role="img" aria-label={`Poslednjih 12 nedelja: ${dayCount(totals.done)} sa treningom, ${totals.missed} propušteno`}>
          {DAY_SHORT.map((name, index) => <span key={name} style={{ gridRow: index + 1 }}>{index % 2 === 0 && name}</span>)}
          {days.map(({ day, status }, index) => (
            <i key={day} className={styles[{ planned: 'next' }[status] ?? status]} style={{ gridRow: (index % 7) + 1, gridColumn: Math.floor(index / 7) + 2 }} title={`${longDay(day)}: ${DAYS[status]}`} />
          ))}
          {days.filter((_, index) => index % 14 === 0).map(({ day }, index) => <small key={day} style={{ gridColumn: `${index * 2 + 2} / span 2` }}>{tinyDate(day)}</small>)}
        </div>
        <div className={styles.insight}>
          <p className={styles.number}><strong>{number}</strong> {words.join(' ')} zaredom</p>
          <p>
            {streak.weeks ? `Bar jedan trening svake nedelje od ${sinceDay(streak.since)}. ` : 'Jedan trening ove nedelje je dovoljan da počne nov niz. '}
            {streak.record > streak.weeks && `Najduži niz do sada: ${weekCount(streak.record)}${streak.weeks ? ` – još ${count(left, 'nedelju', 'nedelje', 'nedelja')} do novog rekorda` : ''}.`}
            {streak.weeks > 1 && streak.record === streak.weeks && 'Ovo je tvoj najduži niz do sada!'}
          </p>
          <dl>
            <div><dd>{totals.done}</dd><dt>{dayCount(totals.done).replace(/^\d+ /, '')} sa treningom</dt></div>
            <div><dd>{totals.missed}</dd><dt>propušteno</dt></div>
            <div><dd>{all ? `${Math.round((totals.done / all) * 100)} %` : '–'}</dd><dt>dolazaka po planu</dt></div>
          </dl>
        </div>
      </div>
    </section>
  )
}
