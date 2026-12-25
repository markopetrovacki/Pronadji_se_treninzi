import { clock } from '../../training.js'
import styles from './Rest.module.css'

/** Pauza na telefonu: velika kartica umesto unosa. */
export function RestCard({ rest, caption }) {
  return (
    <section className={styles.card} aria-label="Pauza">
      <p className={styles.saved}>{rest.rest.text}</p>
      <p className={styles.clock} role="timer">{clock(rest.left)}</p>
      <p>{caption}</p>
      <div className={styles.change}>
        <button type="button" onClick={() => rest.add(-15)}>− 15 s</button>
        <button type="button" onClick={() => rest.add(15)}>+ 15 s</button>
      </div>
      <button type="button" className="button button-coral" onClick={rest.stop}>Preskoči pauzu</button>
    </section>
  )
}

/** Pauza na računaru: traka na dnu ekrana, da serije ostanu vidljive. */
export function RestBar({ rest, next }) {
  return (
    <section className={styles.bar} aria-label="Pauza">
      <div className="container">
        <p className={styles.clock} role="timer">{clock(rest.left)}</p>
        <div className={styles.text}>
          <p>{rest.rest.text}</p>
          {next && <strong>Sledeće: {next}</strong>}
        </div>
        <div className={styles.change}>
          <button type="button" onClick={() => rest.add(-15)}>− 15 s</button>
          <button type="button" onClick={() => rest.add(15)}>+ 15 s</button>
        </div>
        <button type="button" className="button button-coral" onClick={rest.stop}>Preskoči pauzu</button>
      </div>
      <span className={styles.left} style={{ width: `${(rest.left / rest.rest.total) * 100}%` }} />
    </section>
  )
}
