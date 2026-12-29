import { useState } from 'react'
import { Link } from 'react-router'
import { GOALS } from '../../body.js'
import Avatar from '../../components/Avatar.jsx'
import ConfirmModal from '../../components/ConfirmModal.jsx'
import Icon from '../../components/Icon.jsx'
import MessageButton from '../../components/MessageButton.jsx'
import Stars from '../../components/Stars.jsx'
import UserNav from '../../components/UserNav.jsx'
import { formatDate } from '../../format.js'
import { getCollaboration, hasBodyConsent } from '../../profileApi.js'
import { MODES, SCOPES } from '../../trainers.js'
import { endCollaboration, getCollaborations, getRequests, withdrawRequest } from '../../trainersApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import ReviewModal from './ReviewModal.jsx'
import ShareModal from './ShareModal.jsx'
import styles from './Requests.module.css'

const isActive = (request) =>
  request.status === 'pending' || (request.status === 'accepted' && !request.collaboration_ended_at)

const REVIEW_STATUS = {
  pending: 'Čeka proveru, pa postaje javan.',
  approved: 'Objavljen je na profilu trenera.',
  rejected: 'Nije objavljen. Možeš da ga izmeniš i pošalješ ponovo.',
}

export default function Requests() {
  const [open, setOpen] = useState(null) // { name: 'share' | 'withdraw' | 'end' | 'review', request, collaboration }
  const { data, error, reload } = useLoad(async () => {
    const [requests, collaborations, current, consent] = await Promise.all([
      getRequests(), getCollaborations(), getCollaboration(), hasBodyConsent(),
    ])
    return { requests, collaborations, current, consent }
  }, 'zahtevi')
  if (!data) return <Loading error={error} onRetry={reload} />

  const { requests, collaborations, current, consent } = data
  const active = requests.filter(isActive)
  const earlier = requests.filter((request) => !isActive(request))
  const collaborationOf = (request) => collaborations.find((item) => item.id === request.collaboration_id)
  const close = () => setOpen(null)
  const done = async () => {
    await reload()
    close()
  }
  const show = (name, request) => setOpen({ name, request, collaboration: collaborationOf(request) })

  return (
    <>
      <title>Moji zahtevi | Pronađi se</title>
      <UserNav />
      <div className={styles.page}>
        <div className="container">
          <h1>Moji zahtevi</h1>
          <p className={styles.intro}>Ovde pratiš šta je sa zahtevima koje šalješ trenerima.</p>
          {error && <p className={styles.error} role="alert">{error}</p>}

          {active.map((request) => (
            <ActiveRequest
              key={request.id}
              request={request}
              shared={request.status === 'accepted' && current ? current.shared : request.shared}
              collaboration={collaborationOf(request)}
              onOpen={(name) => show(name, request)}
            />
          ))}
          {!active.length && (
            <div className={`${styles.card} ${styles.empty}`}>
              <h2>{earlier.length ? 'Trenutno nemaš zahtev koji čeka' : 'Još nemaš nijedan zahtev'}</h2>
              <p>Izaberi trenera, napiši mu šta želiš, i ovde ćeš videti odgovor.</p>
              <Link to="/treneri" className="button button-coral">Pogledaj trenere</Link>
            </div>
          )}

          {earlier.length > 0 && <h2 className={styles.subtitle}>Raniji zahtevi</h2>}
          {earlier.map((request) => (
            <EarlierRequest
              key={request.id}
              request={request}
              collaboration={collaborationOf(request)}
              onOpen={(name) => show(name, request)}
            />
          ))}
        </div>
      </div>

      {open?.name === 'share' && (
        <ShareModal
          request={open.request}
          collaboration={open.request.status === 'accepted' ? current : null}
          consent={consent}
          onClose={close}
          onSaved={done}
        />
      )}
      {open?.name === 'withdraw' && (
        <ConfirmModal
          title="Povuci zahtev?"
          text="Trener više neće videti tvoj zahtev ni poruku. Kasnije možeš da pošalješ novi."
          confirm="Povuci"
          cancel="Zadrži zahtev"
          onConfirm={async () => { await withdrawRequest(open.request.id); await done() }}
          onClose={close}
        />
      )}
      {open?.name === 'end' && (
        <ConfirmModal
          title="Prekini saradnju?"
          text={`${open.request.trainer_name} odmah gubi pristup tvom planu i podacima, a zakazani termini se otkazuju. Tvoj plan i merenja ostaju kod tebe.`}
          confirm="Prekini saradnju"
          cancel="Odustani"
          onConfirm={async () => { await endCollaboration(); await done() }}
          onClose={close}
        />
      )}
      {open?.name === 'review' && (
        <ReviewModal collaboration={open.collaboration} onClose={close} onSaved={done} />
      )}
    </>
  )
}

function Person({ request, small, text, status, tone }) {
  return (
    <div className={`${styles.person} ${small ? styles.small : ''}`}>
      <Avatar name={request.trainer_name} url={request.trainer_avatar_url} className={styles.avatar} />
      <div>
        <h3><Link to={`/treneri/${request.trainer_id}`}>{request.trainer_name}</Link></h3>
        <p>{text}</p>
      </div>
      <span className={`${styles.status} ${styles[tone]}`}>{status}</span>
    </div>
  )
}

function ActiveRequest({ request, shared, collaboration, onOpen }) {
  const accepted = request.status === 'accepted'
  const steps = [
    ['Zahtev poslat', request.created_at],
    ['Trener je pogledao zahtev', request.seen_at ?? (accepted ? request.responded_at : null)],
    accepted ? ['Saradnja prihvaćena', request.responded_at] : ['Odgovor', null],
  ]
  const scopes = shared.map((scope) => SCOPES[scope].toLowerCase())

  return (
    <article className={styles.card}>
      <Person
        request={request}
        text={[
          `Cilj: ${GOALS[request.goal].toLowerCase()}`,
          `${request.days_per_week} puta nedeljno`,
          [MODES[request.mode].toLowerCase(), request.mode === 'in_person' && request.trainer_city].filter(Boolean).join(', '),
        ].join(' · ')}
        status={accepted ? 'Prihvaćen' : 'Čeka odgovor'}
        tone={accepted ? 'good' : 'waiting'}
      />
      <div className={styles.columns}>
        <div>
          <h4>Tok zahteva</h4>
          <ol className={styles.steps}>
            {steps.map(([label, date]) => (
              <li key={label} className={date ? styles.done : undefined}>
                <span aria-hidden="true">{date && <Icon name="kvacica" size={14} />}</span>
                {label}
                <small>{date ? formatDate(date) : 'čeka se'}</small>
              </li>
            ))}
          </ol>
        </div>
        <div className={styles.shared}>
          <h4>{accepted ? 'Trener sada vidi' : 'Trener zasad vidi samo'}</h4>
          <p>
            Ime, poruku, cilj, iskustvo i termine{accepted && scopes.length > 0 && `, ${scopes.join(', ')}`}.
            {!accepted && (scopes.length ? ` Ako prihvati, videće i: ${scopes.join(', ')}.` : ' Merenja i telefon ne deliš.')}
          </p>
          <button type="button" onClick={() => onOpen('share')}>Promeni šta deliš</button>
        </div>
      </div>
      <details className={styles.message}>
        <summary>Tvoja poruka</summary>
        <p>{request.message}</p>
      </details>
      {accepted && collaboration && <OwnReview collaboration={collaboration} onOpen={() => onOpen('review')} />}
      <div className={styles.actions}>
        {accepted ? (
          <>
            <Link to="/moj-plan/kalendar" className="button button-coral">Otvori zajednički plan</Link>
            <MessageButton collaborationId={request.collaboration_id} base="/poruke" />
            <button type="button" className={styles.danger} onClick={() => onOpen('end')}>Prekini saradnju</button>
          </>
        ) : (
          <button type="button" className="button button-outline" onClick={() => onOpen('withdraw')}>Povuci zahtev</button>
        )}
      </div>
    </article>
  )
}

function EarlierRequest({ request, collaboration, onOpen }) {
  const [status, tone] = {
    rejected: ['Odbijen', 'bad'],
    withdrawn: ['Povučen', 'neutral'],
    accepted: ['Saradnja završena', 'neutral'],
  }[request.status]
  const text = collaboration
    ? `Saradnja od ${formatDate(collaboration.started_at)} do ${formatDate(collaboration.ended_at)}`
    : [
      `Poslat ${formatDate(request.created_at)}`,
      request.responded_at && `${request.status === 'rejected' ? 'odgovor' : 'povučen'} ${formatDate(request.responded_at)}`,
    ].filter(Boolean).join(' · ')

  return (
    <article className={styles.card}>
      <Person request={request} small text={text} status={status} tone={tone} />
      {request.trainer_reply && (
        <div className={styles.reply}>
          <strong>Poruka trenera</strong>
          <p>{request.trainer_reply}</p>
        </div>
      )}
      {collaboration && <OwnReview collaboration={collaboration} onOpen={() => onOpen('review')} />}
      {collaboration && <MessageButton collaborationId={collaboration.id} base="/poruke" className={styles.link} />}
      {request.status === 'rejected' && <Link to="/treneri" className={styles.link}>Pogledaj druge trenere</Link>}
    </article>
  )
}

/** Utisak koji je korisnik ostavio, ili poziv da ga ostavi. */
function OwnReview({ collaboration, onOpen }) {
  const { review } = collaboration
  return (
    <div className={styles.review}>
      {review ? (
        <>
          <p><strong>Tvoj utisak</strong> <Stars rating={review.rating} /></p>
          {review.body && <p className={styles.reviewText}>{review.body}</p>}
          <small>{REVIEW_STATUS[review.status]}</small>
        </>
      ) : <p>Kako ti je bilo da radiš sa ovim trenerom? Tvoj utisak pomaže drugima da izaberu.</p>}
      <button type="button" className={styles.link} onClick={onOpen}>{review ? 'Izmeni utisak' : 'Ostavi utisak'}</button>
    </div>
  )
}
