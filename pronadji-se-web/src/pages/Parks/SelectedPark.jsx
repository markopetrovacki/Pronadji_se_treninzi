import { useState } from 'react'
import { Link } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Icon from '../../components/Icon.jsx'
import Stars from '../../components/Stars.jsx'
import { formatNumber } from '../../format.js'
import { ratePark } from '../../parksApi.js'
import { count } from '../../training.js'
import styles from './Parks.module.css'
import { PARKS_PAGE, googleMapsUrl, placeOf } from './parks.js'

export default function SelectedPark({ park, onRated }) {
  const features = [
    ...park.equipment,
    park.surface && `Podloga: ${park.surface.toLowerCase()}`,
    park.has_lighting && 'Osvetljenje',
  ].filter(Boolean)
  return (
    <article className={styles.selected}>
      <p className={styles.small}>Izabrani park</p>
      {park.images[0]
        ? <img src={park.images[0]} alt={`Park: ${park.name}`} className={styles.photo} />
        : <p className={styles.noPhoto}><Icon name="mesto" />Još nema fotografije</p>}
      <div className={styles.title}>
        <div>
          <h3>{park.name}</h3>
          <p>{[park.city, placeOf(park)].filter(Boolean).join(' · ')}</p>
        </div>
        <Rating park={park} />
      </div>
      {features.length > 0 && <ul className={styles.features}>{features.map((item) => <li key={item}>{item}</li>)}</ul>}
      {park.description && <p className={styles.description}>{park.description}</p>}
      <div className={styles.links}>
        <a href={googleMapsUrl(park)} target="_blank" rel="noopener noreferrer" className="button button-purple">Otvori u Google mapama</a>
        <a href="#tabela" className="button button-outline">Prikaži u tabeli</a>
      </div>
      <OwnRating park={park} onRated={onRated} />
    </article>
  )
}

export function Rating({ park }) {
  if (park.rating === null) return <p className={styles.rating}><small>Još nema ocena</small></p>
  return (
    <p className={styles.rating}>
      <span><Stars rating={park.rating} /><strong>{formatNumber(park.rating, 1)}</strong></span>
      <small>{count(park.rating_count, 'ocena', 'ocene', 'ocena')}</small>
    </p>
  )
}

/** Svaki prijavljen korisnik daje jednu ocenu, i može da je promeni. */
function OwnRating({ park, onRated }) {
  const { user } = useAuth()
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)
  if (!user) {
    return <p className={styles.own}>Bio/la si ovde? <Link to={`/prijava?dalje=${PARKS_PAGE}`}>Prijavi se</Link> i oceni park.</p>
  }
  const rate = async (rating) => {
    if (sending) return
    setSending(true)
    try {
      await ratePark(park.id, rating)
      await onRated()
      setNote('Hvala, ocena je sačuvana.')
    } catch (error) {
      setNote(error.message)
    } finally {
      setSending(false)
    }
  }
  return (
    <div className={styles.own}>
      <span>{park.my_rating ? 'Tvoja ocena:' : 'Bio/la si ovde? Oceni park:'}</span>
      <span className={styles.stars} role="group" aria-label="Tvoja ocena">
        {[1, 2, 3, 4, 5].map((number) => (
          <button key={number} type="button" aria-label={`${number} od 5`} aria-pressed={number === park.my_rating} data-full={number <= (park.my_rating ?? 0)} onClick={() => rate(number)}>
            <Icon name="zvezda" size={24} />
          </button>
        ))}
      </span>
      <span role="status">{note}</span>
    </div>
  )
}
