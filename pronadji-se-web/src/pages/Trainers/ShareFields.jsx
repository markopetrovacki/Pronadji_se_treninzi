import { Checkbox } from '../../components/form/fields.jsx'
import { SCOPES } from '../../trainers.js'
import styles from './ShareFields.module.css'

/** Šta trener vidi odmah, a šta tek kada prihvati saradnju. selected: ranije dozvoljeno */
export default function ShareFields({ selected = [], active }) {
  return (
    <>
      <div className={styles.now}>
        <h3>{active ? 'Uvek vidi' : 'Vidi odmah, uz zahtev'}</h3>
        <p>Ime, poruku, cilj, iskustvo, termine i povrede ako ih upišeš. Bez ovoga ne može da odgovori na zahtev.</p>
      </div>
      <fieldset className={styles.later}>
        <legend>{active ? 'Vidi dok traje saradnja' : 'Vidi tek kada prihvati saradnju'}</legend>
        {Object.entries(SCOPES).map(([value, label]) => (
          <Checkbox key={value} name="share" value={value} label={label} defaultChecked={selected.includes(value)} />
        ))}
        <p>{active ? 'Čim nešto isključiš, trener to više ne vidi.' : 'Ako odbije zahtev, ove podatke nikada ne vidi.'}</p>
      </fieldset>
    </>
  )
}
