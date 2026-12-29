import { FEEDBACK_PAGE, deleteFeedback, getFeedback } from '../../adminApi.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { formatDate } from '../../format.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page, useAdmin } from './AdminPanel.jsx'
import { Nothing } from './Moderation.jsx'
import styles from './Admin.module.css'

/** Poruke iz forme „Podeli svoje mišljenje“. Šalju ih i gosti, pa se odgovara emailom. */
export default function FeedbackList() {
  const { summary, reloadSummary } = useAdmin()
  const { data: items, error, reload, setData } = useLoad(() => getFeedback(), 'predlozi')
  if (!items) return <Loading error={error} onRetry={reload} />

  const remove = async (id) => {
    await deleteFeedback(id)
    setData(items.filter((item) => item.id !== id))
    await reloadSummary()
  }
  return (
    <Page title="Predlozi za sajt" text="Stižu preko forme „Podeli svoje mišljenje“. Kada predlog rešiš, obriši ga sa liste.">
      {!items.length ? <Nothing>Nema novih predloga.</Nothing> : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li key={item.id} className={panel.card}>
              <div className={styles.itemHead}>
                <div>
                  <h2>{item.topic}</h2>
                  <p>{[item.name, item.email].filter(Boolean).join(' · ')}</p>
                </div>
                <p className={styles.side}><time>{formatDate(item.created_at)}</time></p>
              </div>
              <p className={styles.quote}>{item.message}</p>
              <div className={styles.decision}>
                <a href={`mailto:${item.email}?subject=${encodeURIComponent(`Pronađi se: ${item.topic}`)}`} className="button button-outline">Odgovori emailom</a>
                <ConfirmButton question="Obrisati predlog?" onConfirm={() => remove(item.id)}>Obriši</ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      {items.length < summary.feedback && items.length >= FEEDBACK_PAGE && (
        <button type="button" className={panel.link} onClick={async () => setData([...items, ...await getFeedback(items.length)])}>Prikaži još</button>
      )}
    </Page>
  )
}
