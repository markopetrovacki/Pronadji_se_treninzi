import { useState } from 'react'
import { getTemplates } from '../../planApi.js'
import { getClients } from '../../trainerApi.js'
import { getOwnTrainer } from '../../trainersApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import Trainings from '../Training/Trainings.jsx'
import { TRAINER_PAGE } from '../Training/trainingsPage.js'
import AppointmentForm from './AppointmentForm.jsx'
import panel from './Panel.module.css'
import styles from './PanelTrainings.module.css'

/** Treninzi koje je trener napravio. Isti su kao na njegovoj stranici Moj plan treninga, a odavde se šalju klijentima. */
export default function PanelTrainings() {
  const [sending, setSending] = useState(null) // trening koji se zakazuje klijentu
  const [sent, setSent] = useState('')
  const { data, error, reload } = useLoad(async () => {
    const [templates, clients, trainer] = await Promise.all([getTemplates(), getClients(), getOwnTrainer()])
    return { templates, clients, trainer }
  }, 'treninzi')
  if (!data) return <Loading error={error} onRetry={reload} />
  const { templates, clients, trainer } = data

  return (
    <div className={panel.page}>
      <title>Treninzi | Pronađi se</title>
      <div className="container">
        <div className={panel.head}>
          <div>
            <h1>Treninzi</h1>
            <p>Napravi trening jednom, pa ga zakaži klijentima ili ga koristi u svom planu.</p>
          </div>
        </div>
        {error && <p className={panel.error} role="alert">{error}</p>}
      </div>
      <Trainings
        templates={templates}
        page={TRAINER_PAGE}
        after={(template, dirty) => (
          <section className={styles.send}>
            <h3>Zakaži klijentu</h3>
            <p>Izaberi klijenta i vreme. Trening ulazi u njegov kalendar kad potvrdi termin.</p>
            {clients.length ? (
              <button type="button" className="button button-green" disabled={dirty} onClick={() => { setSent(''); setSending(template) }}>Zakaži ovaj trening</button>
            ) : <p>Još nemaš klijente.</p>}
            {dirty && <p>Prvo sačuvaj izmene.</p>}
            {sent === template.name && <p role="status" className={styles.done}>Termin je zakazan. Klijent je dobio obaveštenje.</p>}
          </section>
        )}
        onChanged={reload}
      />
      {sending && (
        <AppointmentForm
          clients={clients}
          templateId={sending.id}
          location={trainer.workplace}
          onClose={() => setSending(null)}
          onSaved={() => { setSent(sending.name); setSending(null) }}
        />
      )}
    </div>
  )
}
