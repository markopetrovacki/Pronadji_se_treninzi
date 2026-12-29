import { Link } from 'react-router'
import { decideCertificate, getCertificates } from '../../adminApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page, useAdmin } from './AdminPanel.jsx'
import { Decision, Nothing, StatusTabs, useStatus } from './Moderation.jsx'
import styles from './Admin.module.css'

const EMPTY = {
  pending: 'Nema diploma koje čekaju proveru.',
  approved: 'Još nema proverenih diploma.',
  rejected: 'Nema odbijenih diploma.',
}

const mailTo = (item) => `mailto:${item.trainer_email}?subject=${encodeURIComponent('Provera diplome na sajtu Pronađi se')}&body=${encodeURIComponent(
  `Zdravo ${item.trainer_name},\n\nna svoj profil si dodao/la: ${item.title}. Pre nego što je objavimo, pošalji nam fotografiju ili sken tog dokumenta kao odgovor na ovaj email.\n\nHvala,\nTim Pronađi se`,
)}`

/** Diplome trenera. Trener upisuje samo podatke, a dokument administrator traži emailom. */
export default function Certificates() {
  const status = useStatus()
  const { summary, reloadSummary } = useAdmin()
  const { data, error, reload } = useLoad(async () => ({ status, items: await getCertificates(status) }), status)
  const decide = async (id, approve) => {
    await decideCertificate(id, approve)
    await Promise.all([reload(), reloadSummary()])
  }
  const ready = data?.status === status
  return (
    <Page title="Diplome trenera" text="Sa bar jednom odobrenom diplomom trener dobija oznaku „Proverena diploma“." side={<StatusTabs status={status} waiting={summary.certificates} />}>
      {!ready ? <Loading error={error} onRetry={reload} /> : !data.items.length ? <Nothing>{EMPTY[status]}</Nothing> : (
        <ul className={styles.list}>
          {data.items.map((item) => (
            <li key={item.id} className={panel.card}>
              <div className={styles.itemHead}>
                <div>
                  <h2>{item.title}</h2>
                  <p>{[item.issuer ?? 'Nije navedeno ko ju je izdao', item.year].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
              <p className={styles.person}>
                Trener: <strong>{item.trainer_name}</strong> · {item.trainer_email}
                {item.trainer_id
                  ? <Link to={`/treneri/${item.trainer_id}`} className={panel.link}>Otvori profil</Link>
                  : <span>Profil još nije javan</span>}
              </p>
              <Decision status={status} labels={{ approve: 'Odobri diplomu', reject: status === 'approved' ? 'Povuci odobrenje' : 'Odbij' }} onDecide={(approve) => decide(item.id, approve)}>
                {status === 'pending' && <a href={mailTo(item)} className="button button-outline">Zatraži dokument emailom</a>}
              </Decision>
            </li>
          ))}
        </ul>
      )}
    </Page>
  )
}
