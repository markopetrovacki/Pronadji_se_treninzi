import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { Page, useAdmin } from './AdminPanel.jsx'
import styles from './Admin.module.css'

/** Šta čeka administratora. */
export default function Overview() {
  const { summary } = useAdmin()
  const cards = [
    ['/admin/pitanja', 'Pitanja korisnika', summary.questions, 'Čekaju odgovor tima'],
    ['/admin/utisci', 'Utisci o trenerima', summary.reviews, 'Čekaju odobrenje'],
    ['/admin/diplome', 'Diplome trenera', summary.certificates, 'Čekaju proveru'],
    ['/admin/parkovi', 'Predlozi parkova', summary.parks, 'Čekaju proveru'],
    ['/admin/predlozi', 'Predlozi za sajt', summary.feedback, 'Stigli preko forme na dnu sajta'],
  ]
  const waiting = cards.some(([, , number]) => number > 0)
  return (
    <Page title="Admin deo" text={waiting ? 'Ovo te čeka.' : 'Sve je pregledano, trenutno ništa ne čeka.'}>
      <div className={styles.overview}>
        {cards.map(([to, title, number, text]) => (
          <Link key={to} to={to} className={number ? styles.waiting : undefined}>
            <strong>{number}</strong>
            <h2>{title}</h2>
            <p>{number ? text : 'Nema ništa novo'}</p>
          </Link>
        ))}
        <Link to="/admin/objave/nova" className={styles.write}>
          <span><Icon name="plus-beli" /></span>
          <h2>Napiši objavu</h2>
          <p>Za blog i stranice sportova</p>
        </Link>
      </div>
    </Page>
  )
}
