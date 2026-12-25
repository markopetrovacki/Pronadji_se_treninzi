import { Link } from 'react-router'
import styles from './Logo.module.css'

export default function Logo() {
  return (
    <Link to="/" className={styles.logo}>
      <span className={styles.mark} aria-hidden="true">P</span>
      PRONAĐI SE
    </Link>
  )
}
