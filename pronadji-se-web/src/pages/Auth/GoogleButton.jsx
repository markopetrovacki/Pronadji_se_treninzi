import { googleUrl, rememberNext } from '../../authApi.js'
import styles from './Auth.module.css'

/**
 * Dugme za Google i linija „ili emailom“ ispod njega.
 * acceptTerms: na registraciji, gde uz dugme piše da nastavkom prihvata uslove
 * next: gde ide posle prijave; prazno = svoj profil
 */
export default function GoogleButton({ acceptTerms = false, next = '', children }) {
  return (
    <>
      <a href={googleUrl(acceptTerms)} className={styles.google} onClick={() => rememberNext(next)}>
        {/* Zvanični znak sa Google stranice za brend (vidi README). Dok ga nema, ostaje samo tekst. */}
        <img
          src="/ikone/google.svg"
          width={20}
          height={20}
          alt=""
          onError={(event) => { event.currentTarget.style.display = 'none' }}
        />
        Nastavi preko Google naloga
      </a>
      {children}
      <p className={styles.or}>ili emailom</p>
    </>
  )
}
