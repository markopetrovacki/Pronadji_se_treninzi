import styles from './KgLadder.module.css'

// Poređenja od najlakšeg do najtežeg: naziv, „jedan klavir“, kilogrami
const STEPS = [
  ['Bicikl', 'jedan bicikl', 12],
  ['Pas', 'jedan veliki pas', 40],
  ['Frižider', 'jedan frižider', 80],
  ['Motor', 'jedan motor', 200],
  ['Klavir', 'jedan klavir', 300],
  ['Konj', 'jedan konj', 500],
  ['Auto', 'jedan porodični auto', 1200],
  ['Slon', 'jedan slon', 5000],
  ['Kamion', 'jedan pun kamion', 20000],
]
const format = (value) => Math.round(value).toLocaleString('sr-Latn', { useGrouping: 'always' })

/** Zbir skinutih kilograma. Postoji tek kada to dozvoli dovoljno klijenata. */
export default function KgLadder({ kg, title }) {
  const reached = STEPS.filter(([, , weight]) => weight <= kg).length
  const start = Math.min(Math.max(reached - 3, 0), STEPS.length - 4)
  const shown = STEPS.slice(start, start + 4)
  const last = STEPS[reached - 1]
  const next = STEPS[reached]

  return (
    <div className={styles.card}>
      <div>
        <p className={styles.total}>{format(kg)} kg</p>
        <h2>{title}</h2>
        <p>
          {last && `To je teže nego ${last[1]}. `}
          {next && `Sledeće poređenje na redu: ${next[0].toLowerCase()}.`}
        </p>
        <small>Zbir merenja klijenata koji su dozvolili da se računaju.</small>
      </div>
      <ol>
        {shown.map(([name, , weight], index) => (
          <li key={name} className={[weight <= kg && styles.reached, shown[index + 1]?.[2] <= kg && styles.passed].filter(Boolean).join(' ')}>
            <strong>{name}</strong>
            {format(weight)} kg
          </li>
        ))}
      </ol>
    </div>
  )
}
