import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { EXPERIENCE, GOALS } from '../../body.js'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import { ago } from '../../dates.js'
import { formatDate } from '../../format.js'
import { REQUESTS_PAGE, getTrainerRequests, openRequest } from '../../trainerApi.js'
import { MODES, SCOPES, fullName } from '../../trainers.js'
import { useLoad } from '../../useLoad.js'
import { usePhone } from '../../usePhone.js'
import Loading from '../Profile/Loading.jsx'
import { usePanel } from './Panel.jsx'
import RequestDecision from './RequestDecision.jsx'
import panel from './Panel.module.css'
import styles from './PanelRequests.module.css'

const TABS = [
  ['pending', 'na-cekanju', 'Na čekanju'],
  ['accepted', 'prihvaceni', 'Prihvaćeni'],
  ['rejected', 'odbijeni', 'Odbijeni'],
]
const EMPTY = {
  pending: 'Trenutno nema novih zahteva.',
  accepted: 'Još nemaš prihvaćenih zahteva.',
  rejected: 'Nemaš odbijenih zahteva.',
}

/** Lista zahteva i izabrani zahtev pored nje; na telefonu se vidi samo jedno od to dvoje. */
export default function PanelRequests() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const phone = usePhone()
  const { summary, reloadSummary } = usePanel()
  const [status] = TABS.find(([, param]) => param === params.get('stanje')) ?? TABS[0]
  const query = params.get('stanje') ? `?stanje=${params.get('stanje')}` : ''

  const { data: requests, error, reload, setData } = useLoad(() => getTrainerRequests(status), status)
  // Na računaru je prvi zahtev odmah otvoren. Na telefonu se ne vidi, pa ne sme da se označi kao pogledan
  const shownId = id ?? (phone ? undefined : requests?.[0]?.id)
  if (!requests) return <Loading error={error} onRetry={reload} />

  const loadMore = async () => setData([...requests, ...await getTrainerRequests(status, requests.length)])
  const answered = async () => {
    await Promise.all([reload(), reloadSummary()])
    navigate('/trener/zahtevi', { replace: true })
  }

  return (
    <div className={panel.page}>
      <title>Zahtevi za saradnju | Pronađi se</title>
      <div className={`container ${id ? styles.opened : styles.closed}`}>
        <div className={panel.head}>
          <div>
            <h1>Zahtevi za saradnju</h1>
            <p>Izaberi zahtev, pogledaj ko ti piše i odgovori.</p>
          </div>
          <nav className={panel.tabs} aria-label="Stanje zahteva">
            {TABS.map(([value, param, label]) => (
              <Link key={value} to={`/trener/zahtevi?stanje=${param}`} aria-current={value === status ? 'page' : undefined}>
                {label}<span>{summary[value]}</span>
              </Link>
            ))}
          </nav>
        </div>

        {!requests.length && !id ? (
          <div className={`${panel.card} ${panel.empty}`}><p>{EMPTY[status]}</p></div>
        ) : (
          <div className={styles.columns}>
            <div className={styles.list}>
              <ul>
                {requests.map((request) => (
                  <li key={request.id}>
                    <Link to={`/trener/zahtevi/${request.id}${query}`} state={{ keepScroll: true }} aria-current={String(request.id) === String(shownId) ? 'true' : undefined}>
                      <Avatar name={fullName(request)} url={request.avatar_url} className={styles.avatar} />
                      <div>
                        <strong>{fullName(request)}{!request.seen_at && request.status === 'pending' && String(request.id) !== String(shownId) && <b>Novo</b>}</strong>
                        <small>{GOALS[request.goal]}</small>
                      </div>
                      <time>{ago(request.created_at)}</time>
                      <p>{request.message}</p>
                    </Link>
                  </li>
                ))}
              </ul>
              {requests.length < summary[status] && requests.length % REQUESTS_PAGE === 0 && (
                <button type="button" className={panel.link} onClick={loadMore}>Prikaži još</button>
              )}
            </div>
            {shownId && <Request key={shownId} id={shownId} back={`/trener/zahtevi${query}`} onAnswered={answered} />}
          </div>
        )}
      </div>
    </div>
  )
}

function Request({ id, back, onAnswered }) {
  const { data: request, error, reload } = useLoad(() => openRequest(id), id)
  const [closed, setClosed] = useState(false)
  if (!request) return <div className={`${panel.card} ${styles.request}`}><Loading error={error} onRetry={reload} /></div>

  const pending = request.status === 'pending' && !closed
  const scopes = request.will_share.map((scope) => SCOPES[scope])
  const facts = [
    ['Iskustvo', EXPERIENCE[request.experience]],
    ['Može da trenira', `${request.days_per_week} puta nedeljno`],
    ['Način rada', MODES[request.mode]],
    ['Termini', request.available_times ?? 'Nije navedeno'],
    pending && ['Povrede', request.injuries ?? 'Nije navedeno'],
  ].filter(Boolean)

  return (
    <article className={`${panel.card} ${styles.request}`}>
      <Link to={back} className={styles.back}><Icon name="levo" />Svi zahtevi</Link>
      <header>
        <Avatar name={fullName(request)} url={request.avatar_url} className={styles.photo} />
        <div>
          <h2>{fullName(request)}</h2>
          <p>Cilj: {GOALS[request.goal].toLowerCase()}</p>
        </div>
        <p className={styles.sent}>Zahtev poslat<strong>{formatDate(request.created_at)}</strong></p>
      </header>
      <div className={styles.message}>
        <h3>Poruka</h3>
        <p>{request.message}</p>
      </div>
      <dl className={styles.facts}>
        {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {pending && (
        <div className={styles.privacy}>
          <div>
            <h3>Vidiš sada</h3>
            <ul>
              {['Ime i cilj', 'Iskustvo i termine', 'Poruku i povrede, ako ih je naveo/la'].map((text) => <li key={text}><Icon name="vidljivo" />{text}</li>)}
            </ul>
          </div>
          <div>
            <h3>{scopes.length ? 'Vidiš kada prihvatiš' : 'Ostaje skriveno'}</h3>
            <ul>
              {(scopes.length ? scopes : ['Korisnik zasad ne deli merenja ni telefon']).map((text) => <li key={text}><Icon name="skriveno" />{text}</li>)}
            </ul>
          </div>
        </div>
      )}
      {request.trainer_reply && (
        <div className={styles.message}>
          <h3>Tvoj odgovor</h3>
          <p>{request.trainer_reply}</p>
        </div>
      )}
      {pending && <RequestDecision request={request} large onDone={async () => { setClosed(true); await onAnswered() }} />}
      {request.collaboration_id && (
        <Link to={`/trener/klijenti/${request.collaboration_id}`} className={`button button-purple ${styles.open}`}>Otvori stranicu klijenta</Link>
      )}
      {request.status === 'accepted' && !request.collaboration_id && <p className={styles.note}>Saradnja je završena.</p>}
      {request.status === 'withdrawn' && <p className={styles.note}>Korisnik je povukao ovaj zahtev.</p>}
    </article>
  )
}
