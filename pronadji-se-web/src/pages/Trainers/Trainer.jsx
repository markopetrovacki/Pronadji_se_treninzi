import { Link, useParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Avatar from '../../components/Avatar.jsx'
import { addDays, dayName, mondayOf, today } from '../../dates.js'
import { fullName, modesText, yearsOf } from '../../trainers.js'
import { getReviews, getTrainers } from '../../trainersApi.js'
import { count, short } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import KgLadder from './KgLadder.jsx'
import NoTrainer from './NoTrainer.jsx'
import Reviews from './Reviews.jsx'
import TrainerCard, { Areas, Availability, Verified } from './TrainerCard.jsx'
import { loadTrainer } from './loadTrainer.js'
import styles from './Trainer.module.css'

export default function Trainer() {
  const { id } = useParams()
  const { user } = useAuth()
  // Čeka se provera prijave, jer dugme zavisi od toga da li je zahtev već poslat
  if (user === undefined) return <Loading />
  return <Page key={`${id}-${user?.id}`} id={id} user={user} />
}

function Page({ id, user }) {
  const { data, error, reload } = useLoad(async () => {
    const loaded = await loadTrainer(id, user)
    if (!loaded.trainer) return loaded
    const [area] = loaded.trainer.specialties
    const [reviews, similar] = await Promise.all([
      getReviews(id),
      area ? getTrainers({ specialty_id: area.id, limit: 4, seed: id }) : { items: [] },
    ])
    return { ...loaded, reviews, similar: similar.items.filter((item) => item.id !== loaded.trainer.id).slice(0, 3) }
  }, id)

  if (!data) return <Loading error={error} onRetry={reload} />
  if (!data.trainer) return <NoTrainer />

  const { trainer, relation, reviews, similar } = data
  const name = fullName(trainer)
  const contacts = contactsOf(trainer)
  return (
    <>
      <title>{`${name}, trener | Pronađi se`}</title>
      <div className="container">
        <header className={styles.head}>
          <p className={styles.path}><Link to="/">Početna</Link> / <Link to="/treneri">Treneri</Link> / {name}</p>
          <div>
            <Avatar name={name} url={trainer.avatar_url} className={styles.avatar} />
            <div className={styles.identity}>
              <h1>{name}</h1>
              {trainer.headline && <p>{trainer.headline}</p>}
              <div className={styles.tags}>
                <Availability value={trainer.availability} />
                {trainer.city && <span>{trainer.city}</span>}
                {trainer.works_in_person && <span>Uživo</span>}
                {trainer.works_online && <span>Online</span>}
                {trainer.has_verified_certificate && <span className={styles.verified}><Verified>Proverena diploma</Verified></span>}
              </div>
            </div>
            <div className={styles.actions}>
              <ChooseButton trainer={trainer} relation={relation} />
              {contacts.length > 0 && <a href="#kontakt" className="button button-light">Kontakt</a>}
            </div>
          </div>
        </header>
      </div>

      <div className={styles.content}>
        <div className="container">
          <Numbers trainer={trainer} />
          <div className={styles.columns}>
            <div>
              <section className={styles.card}>
                <h2>O meni</h2>
                {trainer.bio && <p className={styles.bio}>{trainer.bio}</p>}
                <Areas areas={trainer.specialties} />
              </section>
              {trainer.certificates.length > 0 && (
                <section className={styles.card}>
                  <h2>Obrazovanje i kursevi</h2>
                  <ul className={styles.certificates}>
                    {trainer.certificates.map((item) => (
                      <li key={item.id}>
                        <strong>{item.year ?? '–'}</strong>
                        <div>
                          <h3>{item.title}</h3>
                          {item.issuer && <p>{item.issuer}</p>}
                        </div>
                        <Verified>Provereno</Verified>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <Reviews trainer={trainer} first={reviews} />
            </div>
            <aside>
              <WhereAndWhen trainer={trainer} />
              {contacts.length > 0 && (
                <section id="kontakt" className={styles.card}>
                  <h2>Kontakt</h2>
                  <p className={styles.muted}>Prvo se upoznajte: javi se treneru na mrežama ili emailom i pitaj ga šta te zanima. Kad se dogovorite, ovde zajedno pratite plan i treninge.</p>
                  <ul className={styles.contacts}>
                    {contacts.map((item) => (
                      <li key={item.label}>
                        <span aria-hidden="true">{item.sign}</span>
                        <p>
                          {item.label}
                          <a href={item.href} {...(item.external && { target: '_blank', rel: 'noopener noreferrer nofollow' })}>{item.text}</a>
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {relation !== 'self' && (
                <section className={styles.invite}>
                  <h2>{relation === 'mine' ? 'Ovo je tvoj trener' : 'Želiš da treniramo zajedno?'}</h2>
                  <p>
                    {relation === 'mine'
                      ? 'Plan i kalendar uređujete zajedno, na istom mestu.'
                      : 'Pošalji zahtev. Kada ga prihvatim, zajedno uređujemo tvoj plan treninga na istom mestu.'}
                  </p>
                  <ChooseButton trainer={trainer} relation={relation} />
                </section>
              )}
            </aside>
          </div>
        </div>
      </div>

      <div className={`container ${styles.bottom}`}>
        {trainer.total_kg_lost && <KgLadder kg={trainer.total_kg_lost} title="skinuli su zajedno klijenti ovog trenera" />}
        {similar.length > 0 && (
          <section>
            <div className={styles.similarHead}>
              <h2>Slični treneri</h2>
              <Link to="/treneri" className="button button-outline">Svi treneri</Link>
            </div>
            <div className={styles.similar}>
              {similar.map((item) => <TrainerCard key={item.id} trainer={item} />)}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

/** Glavno dugme zavisi od toga da li je zahtev već poslat i da li trener ima mesta. */
function ChooseButton({ trainer, relation }) {
  if (relation === 'self') return <span className={styles.state}>Ovako te vide klijenti</span>
  if (relation === 'mine') return <Link to="/moj-plan/kalendar" className="button button-coral">Otvori zajednički plan</Link>
  if (relation === 'pending') return <Link to="/moji-zahtevi" className="button button-coral">Zahtev je poslat · prati</Link>
  if (relation === 'other') return <Link to="/moji-zahtevi" className="button button-coral">Već imaš trenera</Link>
  if (trainer.availability === 'full') return <span className={styles.state}>Trenutno ne prima nove klijente</span>
  return <Link to={`/treneri/${trainer.id}/zahtev`} className="button button-coral">Izaberi trenera</Link>
}

/** Samo brojke koje postoje; bez ijedne nema ni kartice. */
function Numbers({ trainer }) {
  const experience = yearsOf(trainer)
  const word = (number, ...forms) => count(number, ...forms).split(' ').slice(1).join(' ')
  const items = [
    experience > 0 && [experience, word(experience, 'godina iskustva', 'godine iskustva', 'godina iskustva')],
    trainer.client_count > 0 && [trainer.client_count, word(trainer.client_count, 'klijent do sada', 'klijenta do sada', 'klijenata do sada')],
    trainer.review_count > 0 && [short(trainer.rating), `ocena · ${count(trainer.review_count, 'utisak', 'utiska', 'utisaka')}`],
    trainer.availability !== 'full' && trainer.free_places > 0
      && [trainer.free_places, word(trainer.free_places, 'slobodno mesto', 'slobodna mesta', 'slobodnih mesta')],
  ].filter(Boolean)
  if (!items.length) return null
  return (
    <ul className={styles.numbers}>
      {items.map(([value, text]) => <li key={text}><strong>{value}</strong>{text}</li>)}
    </ul>
  )
}

/** 08:00:00 -> 08, a 08:30:00 -> 08:30 */
const hour = (time) => time.slice(0, 5).replace(':00', '')
const minutesOf = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))

function WhereAndWhen({ trainer }) {
  const hours = trainer.working_hours
  if (!hours.length && !trainer.workplace && !trainer.city) return null
  const total = hours.reduce((sum, item) => sum + minutesOf(item.ends_at) - minutesOf(item.starts_at), 0) / 60
  const place = [trainer.city, `treninzi ${modesText(trainer)}`].filter(Boolean).join(' · ')
  return (
    <section className={styles.card}>
      <h2>Gde i kada radim</h2>
      <div>
        {trainer.workplace && <h3>{trainer.workplace}</h3>}
        <p className={styles.muted}>{place}</p>
      </div>
      {hours.length > 0 && (
        <dl className={styles.hours}>
          {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
            const day = hours.filter((item) => item.weekday === weekday)
            return (
              <div key={weekday} className={day.length ? undefined : styles.off}>
                <dt>{dayName(addDays(mondayOf(today()), weekday - 1))}</dt>
                <dd>{day.length ? `${day.map((item) => `${hour(item.starts_at)}–${hour(item.ends_at)}`).join(', ')} h` : 'Ne radi'}</dd>
              </div>
            )
          })}
          <div className={styles.total}><dt>Ukupno nedeljno</dt><dd>{short(total)} h</dd></div>
        </dl>
      )}
    </section>
  )
}

export const contactsOf = (trainer) => [
  trainer.contact_email && { sign: '@', label: 'Email', text: trainer.contact_email, href: `mailto:${trainer.contact_email}` },
  trainer.instagram && { sign: 'IG', label: 'Instagram', text: `@${trainer.instagram}`, href: `https://www.instagram.com/${trainer.instagram}`, external: true },
  // Drugačija adresa bi mogla da pokrene kod, pa se prikazuje samo https
  trainer.youtube?.startsWith('https://') && { sign: 'YT', label: 'YouTube', text: 'Otvori kanal', href: trainer.youtube, external: true },
].filter(Boolean)
