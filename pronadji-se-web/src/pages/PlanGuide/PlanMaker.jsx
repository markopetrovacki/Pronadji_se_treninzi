import { useState } from 'react'
import { DAY_SHORT } from '../../dates.js'
import { OPTIONS, TYPES, weekFor } from './weekExample.js'
import styles from './PlanMaker.module.css'

/** Izbor cilja, mesta, dana i nivoa, i odmah primer nedelje. */
export default function PlanMaker() {
  const [choice, setChoice] = useState({ goal: 'strength', place: 'home', days: '3', level: 'beginner' })
  const place = OPTIONS.place[1][choice.place].toLowerCase()
  return (
    <div className={styles.card}>
      <div className={styles.options}>
        {Object.entries(OPTIONS).map(([name, [label, values]]) => (
          <div key={name} role="group" aria-label={label}>
            <p>{label}</p>
            {Object.entries(values).map(([value, text]) => (
              <button key={value} type="button" aria-pressed={choice[name] === value} onClick={() => setChoice({ ...choice, [name]: value })}>{text}</button>
            ))}
          </div>
        ))}
      </div>
      <h3>Primer nedeljnog rasporeda <span>7 dana</span></h3>
      <ol className={styles.week}>
        {weekFor(choice).map((day, index) => (
          <li key={DAY_SHORT[index]} className={styles[day.type]}>
            <b>{DAY_SHORT[index]}</b>
            <span>{TYPES[day.type]}</span>
            <strong>{day.title}</strong>
            {day.minutes && <small>{day.minutes} min · {place}<br /><i> · </i>Nivo: {day.level}</small>}
          </li>
        ))}
      </ol>
      <p className={styles.note}>
        Svaki plan ima dane odmora: oporavak je deo treninga. Plan možeš da menjaš, a sa trenerom ga
        uređujete zajedno u istom prozoru.
      </p>
    </div>
  )
}
