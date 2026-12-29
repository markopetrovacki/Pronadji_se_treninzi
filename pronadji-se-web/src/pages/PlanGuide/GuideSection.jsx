import styles from './PlanGuide.module.css'

/** Odeljak uputstva. theme: white, mint ili purple; action: dugme desno od naslova */
export default function GuideSection({ id, title, text, theme = 'white', action, children }) {
  return (
    <section id={id} className={`${styles.section} ${styles[theme]}`}>
      <div className="container">
        <div className={styles.head}>
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  )
}
