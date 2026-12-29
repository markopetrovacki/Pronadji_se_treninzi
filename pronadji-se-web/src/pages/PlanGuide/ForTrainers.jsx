import { Link } from 'react-router'
import Avatar from '../../components/Avatar.jsx'
import { experienceText, fullName } from '../../trainers.js'
import { getTrainers } from '../../trainersApi.js'
import { useLoad } from '../../useLoad.js'
import { Availability } from '../Trainers/TrainerCard.jsx'
import styles from './ForTrainers.module.css'

const STEPS = [
  ['Registruj se kao trener', 'Izaberi opciju „Ja sam trener“ i popuni kratak profil.'],
  ['Prihvati klijente', 'Objavi profil. Klijenti ti šalju zahtev za saradnju, a ti biraš koga prihvataš.'],
  ['Prati i uređuj planove', 'Gledaj napredak i menjaj plan u zajedničkom prozoru.'],
]
const ADVICE = [
  'Postavljaj realne ciljeve, bez obećanja brzih rezultata.',
  'Planiraj dane odmora i oporavka.',
  'Prati podatke pre nego što promeniš plan.',
  'Čuvaj privatnost podataka svojih klijenata.',
]
// Izmišljen primer, da trener vidi kako izgleda lista klijenata
const CLIENTS = [
  ['K1', 'Klijent 1', 'Cilj: kondicija', 62, 'Trening danas'],
  ['K2', 'Klijent 2', 'Cilj: snaga', 35, 'Plan čeka izmenu'],
  ['K3', 'Klijent 3', 'Cilj: zdravlje', 80, 'Dan odmora'],
]

export default function ForTrainers() {
  return (
    <>
      <div className={styles.columns}>
        <div>
          <h3>Kako da napraviš nalog</h3>
          <ol className={styles.steps}>
            {STEPS.map(([title, text], index) => (
              <li key={title}><span>{index + 1}</span><div><strong>{title}</strong><p>{text}</p></div></li>
            ))}
          </ol>
          <hr />
          <h3>Smernice za trenere</h3>
          <ul className={styles.advice}>{ADVICE.map((text) => <li key={text}>{text}</li>)}</ul>
        </div>
        <Clients />
      </div>
      <Recommended />
    </>
  )
}

function Clients() {
  return (
    <div className={styles.window} role="img" aria-label="Primer liste klijenata u trenerskom panelu">
      <p className={styles.bar}><strong>Moji klijenti</strong><span>3 aktivna</span></p>
      <ul>
        {CLIENTS.map(([short, name, goal, percent, state]) => (
          <li key={short}>
            <b>{short}</b>
            <div>
              <p><strong>{name}</strong><span>{goal}</span></p>
              <div className={styles.track}><i style={{ width: `${percent}%` }} /></div>
              <p><span>{state}</span><em>{percent} %</em></p>
            </div>
          </li>
        ))}
      </ul>
      <small>Klikom na klijenta otvaraš zajednički plan.</small>
    </div>
  )
}

/** Tri trenera sa najboljom ocenom. Bez njih se ceo deo ne prikazuje. */
function Recommended() {
  const { data } = useLoad(() => getTrainers({ limit: 3, sort: 'rating' }), 'preporuceni')
  if (!data?.items.length) return null
  return (
    <div className={styles.recommended}>
      <h3>Preporučeni treneri</h3>
      <p>Uporedi specijalizaciju, iskustvo i dostupnost pre nego što izabereš trenera.</p>
      <ul>
        {data.items.map((trainer) => {
          const experience = experienceText(trainer)
          return (
            <li key={trainer.id}>
              <Link to={`/treneri/${trainer.id}`}>
                <Avatar name={fullName(trainer)} url={trainer.avatar_url} className={styles.avatar} />
                <span>
                  <strong>{fullName(trainer)}</strong>
                  <small>{trainer.specialties.slice(0, 2).map((item) => item.name).join(' i ')}</small>
                  {experience && <small>Iskustvo: {experience}</small>}
                </span>
                <Availability value={trainer.availability} />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
