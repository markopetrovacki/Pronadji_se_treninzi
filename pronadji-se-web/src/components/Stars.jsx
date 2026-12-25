import Icon from './Icon.jsx'
import styles from './Stars.module.css'

/** Ocena od 1 do 5, zaokružena na pola zvezdice. */
export default function Stars({ rating }) {
  const rounded = Math.round(rating * 2) / 2
  return (
    <span className={styles.stars} role="img" aria-label={`Ocena ${String(rating).replace('.', ',')} od 5`}>
      {[1, 2, 3, 4, 5].map((number) => (
        <span key={number} className={number - rounded >= 1 ? styles.empty : undefined}>
          <Icon name={number - rounded === 0.5 ? 'zvezda-pola' : 'zvezda'} />
        </span>
      ))}
    </span>
  )
}

/** Izbor ocene u formi, polje „rating“. */
export function StarChoice({ selected, error }) {
  return (
    <fieldset className={styles.choice}>
      <legend>Ocena</legend>
      <div>
        {/* Obrnut redosled, da CSS može da oboji izabranu i sve zvezdice ispred nje */}
        {[5, 4, 3, 2, 1].map((number) => (
          <label key={number}>
            <input type="radio" name="rating" value={number} defaultChecked={selected === number} aria-label={`${number} od 5`} />
            <Icon name="zvezda" size={36} />
          </label>
        ))}
      </div>
      {error && <p>{error}</p>}
    </fieldset>
  )
}
