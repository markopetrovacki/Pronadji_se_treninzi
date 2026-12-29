import { Link } from 'react-router'
import { latestOf } from '../../body.js'
import Icon from '../../components/Icon.jsx'
import { addMonths, today } from '../../dates.js'
import { formatChange, formatDate, formatNumber } from '../../format.js'
import styles from './HistoryCard.module.css'

/** „Tvoj napredak kroz vreme“: kratak pregled i put do cele istorije. */
export default function HistoryCard({ measurements, totals }) {
  const last = latestOf(measurements, 'weight_kg')
  const first = latestOf(measurements.toReversed(), 'weight_kg')
  const newest = measurements[0].measured_on
  // Nova merenja su preporučena na 1 do 3 meseca
  const next = addMonths(newest, 1)
  const cards = [
    last && ['Početna telesna masa', `${formatNumber(first.value, 1)} kg`, formatDate(first.date)],
    last && ['Trenutna telesna masa', `${formatNumber(last.value, 1)} kg`, last.date === first.date ? 'prvo merenje' : `${formatChange(last.value - first.value, 1)} kg od početka`],
    totals && ['Završeni treninzi', totals.done, totals.first_on ? `od ${formatDate(totals.first_on)}` : 'prvi te čeka'],
    ['Poslednje merenje', formatDate(newest), next > today() ? `sledeće: oko ${formatDate(next)}` : 'vreme je za novo merenje'],
  ].filter(Boolean)

  return (
    <section className={styles.section}>
      <div className={`container ${styles.card}`}>
        <div className={styles.text}>
          <span className={styles.badge}>Istorija napretka</span>
          <h2>Tvoj napredak kroz vreme</h2>
          <p>Uporedi svoja merenja, prati promene i pogledaj koliko si napredovao/la od početka treninga.</p>
          <ul><li>Trend kroz vreme</li><li>Ko je uneo merenje</li><li>Sva merenja</li></ul>
          <Link to="/moj-profil/istorija" className="button button-coral">Pogledaj detaljan napredak <Icon name="strelica-desno-bela" /></Link>
        </div>
        <dl className={styles.numbers}>
          {cards.map(([label, value, note]) => <div key={label}><dt>{label}</dt><dd>{value}</dd><dd>{note}</dd></div>)}
        </dl>
      </div>
    </section>
  )
}
