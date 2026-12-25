import Icon from '../../components/Icon.jsx'
import styles from './PlanIntro.module.css'
import Section from './Section.jsx'

const STEPS = [
  ['Izaberi cilj i nivo', 'Snaga, kondicija ili zdravlje, od početnika do naprednih.'],
  ['Složi dane i vežbe', 'Dodaj vežbe, serije i ponavljanja za svaki dan u nedelji.'],
  ['Treniraj sam ili uz trenera', 'Pozovi ličnog trenera da zajedno gledate isti prozor.'],
]
const EXERCISES = [
  ['Čučanj', '3 x 12', true],
  ['Sklekovi', '3 x 15', true],
  ['Iskoraci', '3 x 10', false],
  ['Plank', '3 x 40 s', false],
]
const PARAMETERS = [
  ['Telesna masa', '84.0', 'kg', '−0.5 kg od 01.12.', 'good'],
  ['Telesne masti', '22.0', '%', '−0.8 % od 01.12.', 'good'],
  ['Mišićna masa', '62.1', 'kg', 'Merenje na vagi · trener', ''],
  ['BMI', '25.6', 'kg/m²', 'Blago povišen', 'high'],
]

/** Slika prozora „Moj plan“. Podaci su samo primer, pa je čitači ekrana preskaču. */
function WindowPreview() {
  return (
    <div className={styles.window} aria-hidden="true">
      <div className={styles.bar}>
        <Icon name="tacke" />
        <span>Moj plan i napredak: Trening A</span>
        <span className="pill" style={{ background: 'var(--coral)' }}>Danas</span>
      </div>
      <div className={styles.body}>
        <div className={styles.plan}>
          <h3>Plan: celo telo, 45 min</h3>
          <ul>
            {EXERCISES.map(([name, sets, done]) => (
              <li key={name} className={done ? styles.done : undefined}>
                <i>{done && '✓'}</i>
                <strong>{name}</strong>
                <span>{sets}</span>
              </li>
            ))}
          </ul>
          <span className={styles.add}>+ Dodaj vežbu</span>
        </div>
        <div className={styles.data}>
          <div className={styles.dataHead}>
            <h3>Moji telesni podaci</h3>
            <span>18.12.2026.</span>
          </div>
          <dl>
            {PARAMETERS.map(([name, value, unit, note, tone]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd><strong>{value}</strong> {unit}</dd>
                <dd className={`${styles.note} ${styles[tone] ?? ''}`}>{note}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.goal}>
            <p><strong>Put do cilja</strong><b>60 %</b></p>
            <div className={styles.track}><i /></div>
            <p><span>Sada: 84.0 kg · 22 % masti</span><span>Cilj: 80 kg · 18 %</span></p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PlanIntro() {
  return (
    <Section
      theme="mint"
      title="Moj plan i lični trener"
      text="Sastavi trening po svojoj meri ili ga radi uživo uz trenera."
      link={{ to: '/moj-plan', label: 'Isprobaj plan', filled: true }}
    >
      <div className={styles.content}>
        <ol className={styles.steps}>
          {STEPS.map(([title, text], index) => (
            <li key={title}>
              <span className={styles.number}>{index + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <WindowPreview />
      </div>
    </Section>
  )
}
