import { Link } from 'react-router'
import styles from './Section.module.css'

/** Odeljak početne strane: naslov, podnaslov, dugme i crvena linija. */
export default function Section({ title, text, link, theme = 'white', children }) {
  const button = theme === 'purple' ? 'button-light' : 'button-dark'
  return (
    <section className={`${styles.section} ${styles[theme]}`}>
      <div className="container">
        <div className={styles.head}>
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
          {link && <Link to={link.to} className={`button ${button} ${styles.link}`}>{link.label}</Link>}
        </div>
        {children}
        {link && <Link to={link.to} className={`button-phone ${link.filled ? 'filled' : ''} ${styles.phoneLink}`}>
          {link.phoneLabel ?? link.label}
        </Link>}
      </div>
    </section>
  )
}
