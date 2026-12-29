import styles from './PlanSection.module.css'

/** Deo stranice Moj plan treninga. id je i adresa: #ciljevi. white: bela pozadina; quiet: na telefonu bez naslova */
export default function PlanSection({ id, title, text, action, white, quiet, children }) {
  return (
    <section id={id} className={`${styles.section} ${white ? styles.white : ''}`}>
      <div className={`container ${styles.head} ${quiet ? styles.quiet : ''}`}>
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
