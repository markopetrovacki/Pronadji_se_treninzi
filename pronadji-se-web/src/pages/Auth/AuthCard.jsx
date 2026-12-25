import Icon from '../../components/Icon.jsx'
import styles from './Auth.module.css'

/** Kartica na sredini stranice: prijava, potvrda emaila, zaboravljena i nova lozinka. */
export default function AuthCard({ title, icon, className = '', children }) {
  return (
    <section className={`${styles.page} ${styles.narrow}`}>
      <title>{`${title} | Pronađi se`}</title>
      <div className={`${styles.card} ${className}`}>
        {icon && <span className={styles.icon}><Icon name={icon} {...ICON_SIZE[icon]} /></span>}
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  )
}

// Prave mere ikona iz dizajna
const ICON_SIZE = {
  koverta: { style: { width: 26, height: 21 } },
  'katanac-ljubicasti': { style: { width: 21, height: 24 } },
}
