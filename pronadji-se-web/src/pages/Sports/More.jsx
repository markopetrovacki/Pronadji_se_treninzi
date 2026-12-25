import { useId, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import styles from './More.module.css'

/** „Pročitaj više“: otvara nekoliko saveta na istom mestu. outlined: dugme sa okvirom */
export default function More({ about, items, outlined }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <div className={styles.more}>
      <ul id={id} hidden={!open}>{items.map((item) => <li key={item}>{item}</li>)}</ul>
      <button
        type="button"
        className={outlined ? `button button-dark ${styles.outlined}` : styles.link}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${open ? 'Prikaži manje' : 'Pročitaj više'}: ${about}`}
        onClick={() => setOpen(!open)}
      >
        {open ? 'Prikaži manje' : 'Pročitaj više'}
        <span className={open ? styles.up : undefined}><Icon name={outlined ? 'strelica-desno-tamna' : 'strelica-koralna'} /></span>
      </button>
    </div>
  )
}
