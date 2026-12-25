import { useEffect, useRef } from 'react'
import Icon from './Icon.jsx'
import styles from './Modal.module.css'

/** Prozor preko stranice. small: kratko pitanje, koje ni na telefonu ne zauzima ceo ekran. Zatvara se dugmetom ili tasterom Escape, a ne klikom sa strane, da se ne izgubi upisano. */
export default function Modal({ title, text, small, onClose, children }) {
  const ref = useRef(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog.open) dialog.showModal()
    // Stranica ispod prozora ne sme da se pomera
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  return (
    <dialog ref={ref} className={`${styles.modal} ${small ? styles.small : ''}`} aria-label={title} onClose={onClose}>
      <div className={styles.head}>
        <div>
          <h2>{title}</h2>
          {text && <p>{text}</p>}
        </div>
        <button type="button" className={styles.close} aria-label="Zatvori" onClick={onClose}>
          <Icon name="zatvori-prozor" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
