import styles from './Chips.module.css'

/** Izbor jedne mogućnosti; „Sve“ je prazna vrednost. */
export default function Chips({ label, options, value, onChange }) {
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {['', ...options].map((option) => (
        <button key={option} type="button" aria-pressed={option === value} onClick={() => onChange(option)}>{option || 'Sve'}</button>
      ))}
    </div>
  )
}
