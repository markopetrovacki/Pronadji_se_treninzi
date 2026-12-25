import { Checkbox } from '../../components/form/fields.jsx'
import styles from './BodyConsent.module.css'

export const CONSENT_ERROR = 'Bez ove dozvole ne možemo da sačuvamo telesne podatke.'

/** Saglasnost za telesne podatke. Traži se samo dok je korisnik ne da. */
export default function BodyConsent({ error }) {
  return (
    <div className={styles.box}>
      <Checkbox
        name="body_consent"
        label="Dozvoljavam da Pronađi se čuva moje telesne podatke radi praćenja napretka"
        error={error}
      />
      <p>
        Podatke vidiš samo ti, dok ih sam/a ne podeliš sa trenerom. Možeš da ih obrišeš u svakom
        trenutku.
      </p>
    </div>
  )
}
