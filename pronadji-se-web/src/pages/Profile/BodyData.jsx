import { Link } from 'react-router'
import {
  DIRECTION_TEXT, GIRTHS, GOALS, activeGoal, bmiFrom, bmiText, digitsOf, directionOf, latestOf,
  rateChange, unitOf,
} from '../../body.js'
import Icon from '../../components/Icon.jsx'
import { ageFrom, formatChange, formatDate, formatNumber } from '../../format.js'
import styles from './BodyData.module.css'

const shortDate = (date) => formatDate(date, { year: false })

/** viewer: gleda trener; onMeasure tada postoji samo ako sme da upiše merenje */
export default function BodyData({ data, onMeasure, viewer = false }) {
  const { profile, measurements, goals } = data
  if (!measurements.length && viewer) return <p className={styles.noGirths}>Još nema podeljenih merenja.</p>
  if (!measurements.length) return <Empty onMeasure={onMeasure} />

  const target = activeGoal(goals, 'weight_kg')
  const girths = GIRTHS.map((girth) => ({ ...girth, latest: latestOf(measurements, girth.field) }))
    .filter((girth) => girth.latest)
  const comparedWith = measurements[1]?.measured_on

  return (
    <>
      <Basics profile={profile} measurements={measurements} target={target} viewer={viewer} />
      <Composition measurements={measurements} viewer={viewer} />

      <div className={styles.titleRow}>
        <div>
          <h3>{viewer ? 'Telesna merenja' : 'Moja telesna merenja'}</h3>
          <p>
            Poslednje merenje: {formatDate(measurements[0].measured_on)}
            {comparedWith && ` · prethodno ${formatDate(comparedWith)}`}
          </p>
        </div>
        <div className={styles.actions}>
          {!viewer && (
            <Link to="/moj-profil/istorija" className={styles.history}>
              <Icon name="istorija" />
              Istorija merenja
            </Link>
          )}
          {onMeasure && (
            <button type="button" className={styles.add} onClick={onMeasure}>
              <Icon name="plus-beli" />
              Unesi nova merenja
            </button>
          )}
        </div>
      </div>

      {girths.length > 0 ? (
        <>
          <Legend goal={profile.goal} />
          <ul className={styles.girths}>
            {girths.map((girth) => (
              <Girth key={girth.field} {...girth} direction={directionOf(girth.field, profile.goal)} />
            ))}
          </ul>
        </>
      ) : (
        <p className={styles.noGirths}>
          {viewer
            ? 'Obimi nisu upisani ili ih klijent ne deli.'
            : 'Još nemaš upisane obime. Dodaj ih ako imaš krojački metar: često pokažu napredak i kada vaga stoji.'}
        </p>
      )}
    </>
  )
}

function Basics({ profile, measurements, target, viewer }) {
  const weight = latestOf(measurements, 'weight_kg')
  const fat = latestOf(measurements, 'body_fat_pct')
  const age = profile.birth_date ? ageFrom(profile.birth_date) : null
  const bmi = weight && profile.height_cm ? bmiFrom(weight.value, profile.height_cm) : null
  const change = (field, latest) =>
    latest?.previous && (
      <Badge rating={rateChange(field, latest.change, directionOf(field, profile.goal, target))}>
        {formatChange(latest.change, 1)} {unitOf(field)} od {shortDate(latest.previous.date)}
      </Badge>
    )

  return (
    <ul className={`${styles.basics} ${viewer ? styles.four : ''}`}>
      <Basic icon="lenjir" label="Visina" value={profile.height_cm} unit="cm" />
      <Basic icon="vaga" label="Telesna masa" value={weight?.value} digits={1} unit="kg">
        {change('weight_kg', weight)}
      </Basic>
      <Basic icon="srce" label="BMI" value={bmi} digits={1} unit="kg/m²">
        {/* Ovi rasponi važe samo za odrasle */}
        {bmi && <Badge>{age !== null && age < 18 ? 'Orijentacioni broj' : bmiText(bmi)}</Badge>}
      </Basic>
      <Basic icon="kap" label="Telesne masti" value={fat?.value} digits={1} unit="%">
        {change('body_fat_pct', fat)}
      </Basic>
      {/* Datum rođenja klijent ne deli sa trenerom */}
      {!viewer && (
        <Basic icon="torta" label="Godine" value={age} unit="god.">
          {profile.birth_date && <Badge>Rođendan {shortDate(profile.birth_date)}</Badge>}
        </Basic>
      )}
    </ul>
  )
}

function Basic({ icon, label, value, digits, unit, children }) {
  const known = value !== null && value !== undefined
  return (
    <li>
      <p className={styles.basicLabel}><span><Icon name={icon} /></span>{label}</p>
      <p className={styles.basicValue}>
        {known ? <><strong>{formatNumber(value, digits)}</strong> {unit}</> : <strong>–</strong>}
      </p>
      {children}
    </li>
  )
}

export function Badge({ rating = 'neutral', children }) {
  return <span className={`${styles.badge} ${styles[rating]}`}>{children}</span>
}

/** Ostali podaci sa vage, svaki iz poslednjeg merenja koje ga ima. */
function Composition({ measurements, viewer }) {
  const kgAndPercent = (m, name) =>
    `${formatNumber(m[`${name}_kg`], 1)} kg${m[`${name}_pct`] === null ? '' : ` · ${formatNumber(m[`${name}_pct`], 1)} %`}`
  const items = [
    ['Mišićna masa', 'muscle_mass_kg', (m) => kgAndPercent(m, 'muscle_mass')],
    ['Masa vode', 'body_water_kg', (m) => kgAndPercent(m, 'body_water')],
    ['Proteinska masa', 'protein_kg', (m) => kgAndPercent(m, 'protein')],
    ['Visceralne masti', 'visceral_fat_level', (m) => `nivo ${m.visceral_fat_level}`],
    ['Mineralna gustina', 'bone_mineral_kg', (m) => kgAndPercent(m, 'bone_mineral')],
    ['Ocena tela', 'body_score', (m) => `${m.body_score} / 100`],
  ]
    .map(([label, field, text]) => [label, latestOf(measurements, field)?.measurement, text])
    .filter(([, measurement]) => measurement)
  if (!items.length) return null

  const [, newest] = items[0]
  const together = items.every(([, measurement]) => measurement === newest)
  return (
    <div className={styles.composition}>
      <div>
        <h3>Sastav tela</h3>
        <p>
          {together
            ? `${formatDate(newest.measured_on)} · ${newest.by_trainer ? 'trener' : viewer ? 'klijentov unos' : 'tvoj unos'}`
            : 'Poslednje upisane vrednosti'}
        </p>
      </div>
      <dl>
        {items.map(([label, measurement, text]) => (
          <div key={label}><dt>{label}</dt><dd>{text(measurement)}</dd></div>
        ))}
      </dl>
    </div>
  )
}

function Legend({ goal }) {
  return (
    <div className={styles.legend}>
      {goal && <strong><Icon name="meta" />Cilj: {GOALS[goal]}</strong>}
      <span className={styles.goodDot}>U skladu sa ciljem</span>
      <span className={styles.badDot}>Suprotno od cilja</span>
      <span className={styles.neutralDot}>Bez značajne promene</span>
      <span className={styles.info}>
        <Icon name="info" />
        Boja promene zavisi od cilja, a ne samo od rasta ili pada.
      </span>
    </div>
  )
}

function Girth({ field, label, latest, direction }) {
  const { value, previous, change } = latest
  return (
    <li>
      <p className={styles.girthLabel}>
        {label}
        {direction && <small>Cilj: {DIRECTION_TEXT[direction]}</small>}
      </p>
      <p className={styles.girthValue}>
        <span><strong>{formatNumber(value, digitsOf(field))}</strong> cm</span>
        {previous && (
          <Badge rating={rateChange(field, change, direction)}>{formatChange(change)} cm</Badge>
        )}
      </p>
      <small>
        {previous
          ? `Prethodno: ${formatNumber(previous.value)} cm (${shortDate(previous.date)})`
          : `Prvo merenje: ${formatDate(latest.date)}`}
      </small>
    </li>
  )
}

export function Empty({ onMeasure }) {
  return (
    <div className={styles.empty}>
      <span><Icon name="vaga-velika" /></span>
      <h3>Još nema merenja</h3>
      <p>
        Ne treba ti posebna vaga. Unesi visinu i masu, a obime dodaj ako imaš metar. Sledeće
        merenje je za 1 do 3 meseca.
      </p>
      <button type="button" onClick={onMeasure}>Unesi prvo merenje</button>
    </div>
  )
}
