import styles from './Profile.module.css'

/** Odeljak profila: naslov, tekst i crvena linija. action je dugme desno od naslova. */
export default function ProfileSection({ id, title, text, theme = 'white', action, children }) {
  return (
    <section id={id} className={`${styles.section} ${styles[theme]}`}>
      <div className="container">
        <div className={styles.sectionHead}>
          <div>
            <h2>{title}</h2>
            {text && <p>{text}</p>}
          </div>
          {action}
        </div>
        {children}
      </div>
    </section>
  )
}
