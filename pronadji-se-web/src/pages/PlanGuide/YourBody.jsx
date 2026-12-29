import { useState } from 'react'
import { bmiFrom } from '../../body.js'
import { NumberField, SelectField } from '../../components/form/fields.jsx'
import { formatNumber } from '../../format.js'
import BodyFigure from '../Profile/BodyFigure.jsx'
import { goalFor, pathTo } from './bodyGoal.js'
import styles from './YourBody.module.css'

// naziv, jedinica, najmanje i najviše što prihvatamo
const FIELDS = {
  height: ['Visina', 'cm', 120, 230],
  weight: ['Telesna masa', 'kg', 30, 300],
  fat: ['Procenat masti', '%', 3, 60],
  muscle: ['Procenat mišića', '%', 15, 65],
}
const GOALS = [
  { value: 'fit', label: 'Zdrava i jaka forma' },
  { value: 'muscle', label: 'Više mišićne mase' },
]
const EXAMPLE = { height: 178, weight: 82, fat: 24, muscle: 38, goal: 'fit' }
const rounded = (value) => formatNumber(value, value % 1 ? 1 : 0)
const whole = (value) => formatNumber(Math.round(value))

/** Proba bez naloga: korisnik unese mere i vidi figuru i put do cilja. Ništa se ne čuva. */
export default function YourBody() {
  const [body, setBody] = useState(EXAMPLE)
  const [figure, setFigure] = useState('male')
  const [errors, setErrors] = useState({})

  const show = (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const next = { goal: form.get('goal') }
    const wrong = {}
    for (const [name, [, unit, min, max]] of Object.entries(FIELDS)) {
      next[name] = Number(form.get(name).trim().replace(',', '.'))
      // Uslov je napisan ovako da i tekst koji nije broj bude greška
      if (!(next[name] >= min && next[name] <= max)) wrong[name] = `Upiši broj od ${min} do ${max} ${unit}.`
    }
    if (!wrong.fat && !wrong.muscle && next.fat + next.muscle > 90) wrong.muscle = 'Masti i mišići zajedno su najviše 90 %.'
    setErrors(wrong)
    if (!Object.keys(wrong).length) setBody(next)
  }

  const goal = goalFor({ ...body, figure })
  const path = pathTo(body, goal)
  const same = Math.abs(goal.weight - body.weight) < 0.5 && Math.abs(goal.fat - body.fat) < 0.5
  const low = bmiFrom(body.weight, body.height) < 18.5
  const draw = ({ weight, fat }, tint) => <BodyFigure figure={figure} bmi={bmiFrom(weight, body.height)} fat={fat} tint={tint} />

  return (
    <div className={styles.columns}>
      <form className={styles.form} onSubmit={show} noValidate>
        <h3>Unesi svoje mere</h3>
        {Object.entries(FIELDS).map(([name, [label, unit]]) => (
          <NumberField key={name} name={name} label={label} suffix={unit} defaultValue={EXAMPLE[name]} error={errors[name]} />
        ))}
        <SelectField name="goal" label="Cilj" options={GOALS} defaultValue="fit" placeholder="Izaberi cilj" />
        <button className="button button-purple">Prikaži</button>
        <small>Ovo je samo proba: podaci se ne čuvaju i ne šalju nigde.</small>
      </form>

      <div className={styles.now}>
        <div className={styles.head}>
          <h3>Tvoje trenutno stanje</h3>
          <div className={styles.toggle} role="group" aria-label="Figura">
            {[['male', 'Muško'], ['female', 'Žensko']].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={figure === value} onClick={() => setFigure(value)}>{label}</button>
            ))}
          </div>
        </div>
        <div className={styles.stage}>
          {draw(body)}
          <span>Visina {rounded(body.height)} cm</span>
        </div>
        <dl className={styles.chips}>
          <div><dt>Telesna masa</dt><dd>{rounded(body.weight)} kg</dd></div>
          <div><dt>Masti</dt><dd>{rounded(body.fat)} %</dd></div>
          <div><dt>Mišići</dt><dd>{rounded(body.muscle)} %</dd></div>
        </dl>
      </div>

      <div className={styles.path}>
        <h3>Tvoj put do cilja</h3>
        <ol>
          {path.map(([label, state], index) => (
            <li key={label}>
              {draw(state, ['#b9b2c6', '#a893d6', '#7c62bd'][index])}
              <strong>{label}</strong>
              <small>{whole(state.weight)} kg</small>
            </li>
          ))}
        </ol>
        <div className={styles.line} aria-hidden="true" />
        {low
          ? <p className={styles.low}>Telesna masa je ispod zdravog raspona, pa ovde ne prikazujemo mršavljenje. O cilju razgovaraj sa lekarom.</p>
          : same && <p className={styles.same}>Već imaš dobar odnos masti i mišića, pa je cilj da zadržiš formu.</p>}
        <dl>
          <div><dt>Telesna masa</dt><dd>{whole(body.weight)} → {whole(goal.weight)} kg</dd></div>
          <div><dt>Procenat masti</dt><dd>{whole(body.fat)} → {whole(goal.fat)} %</dd></div>
          <div><dt>Procenat mišića</dt><dd>{whole(body.muscle)} → {whole(goal.muscle)} %</dd></div>
        </dl>
        <small>Prikaz je orijentacioni, služi kao motivacija i ne zamenjuje savet lekara ili trenera.</small>
      </div>
    </div>
  )
}
