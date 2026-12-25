import styles from './Badge.module.css'

/** Crvena oznaka sa brojem nepročitanog ili onog što čeka. Za nulu se ne vidi ništa. */
export default function Badge({ count }) {
  if (!count) return null
  return <span className={styles.badge}><span aria-hidden="true">{count > 99 ? '99+' : count}</span><span className={styles.hidden}>, novo: {count}</span></span>
}
