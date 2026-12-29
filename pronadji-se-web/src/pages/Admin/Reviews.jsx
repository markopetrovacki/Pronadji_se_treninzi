import { decideReview, getReviewsToCheck } from '../../adminApi.js'
import Stars from '../../components/Stars.jsx'
import { formatDate } from '../../format.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page, useAdmin } from './AdminPanel.jsx'
import { Decision, Nothing, StatusTabs, useStatus } from './Moderation.jsx'
import styles from './Admin.module.css'

const EMPTY = {
  pending: 'Nema novih utisaka.',
  approved: 'Još nema objavljenih utisaka.',
  rejected: 'Nema odbijenih utisaka.',
}

/** Utisci klijenata o trenerima. Na sajtu se vide tek kada se odobre. */
export default function Reviews() {
  const status = useStatus()
  const { summary, reloadSummary } = useAdmin()
  const { data, error, reload } = useLoad(async () => ({ status, items: await getReviewsToCheck(status) }), status)
  const decide = async (id, approve) => {
    await decideReview(id, approve)
    await Promise.all([reload(), reloadSummary()])
  }
  const ready = data?.status === status
  return (
    <Page title="Utisci o trenerima" text="Odobren utisak se odmah vidi na profilu trenera, i ulazi u njegovu ocenu." side={<StatusTabs status={status} waiting={summary.reviews} />}>
      {!ready ? <Loading error={error} onRetry={reload} /> : !data.items.length ? <Nothing>{EMPTY[status]}</Nothing> : (
        <ul className={styles.list}>
          {data.items.map((review) => (
            <li key={review.id} className={panel.card}>
              <div className={styles.itemHead}>
                <div>
                  <h2>{review.client_name}</h2>
                  <p>o treneru: <strong>{review.trainer_name}</strong></p>
                </div>
                <p className={styles.side}><Stars rating={review.rating} /><time>{formatDate(review.created_at)}</time></p>
              </div>
              <p className={styles.quote}>{review.body ?? <em>Samo ocena, bez teksta.</em>}</p>
              <Decision status={status} labels={{ approve: 'Objavi utisak', reject: status === 'approved' ? 'Skloni sa sajta' : 'Odbij' }} onDecide={(approve) => decide(review.id, approve)} />
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}
