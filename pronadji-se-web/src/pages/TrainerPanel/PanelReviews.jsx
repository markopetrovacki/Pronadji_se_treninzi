import { Link } from 'react-router'
import Stars from '../../components/Stars.jsx'
import { getOwnTrainer, getReviews } from '../../trainersApi.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import Reviews from '../Trainers/Reviews.jsx'
import panel from './Panel.module.css'

/** Objavljeni utisci o treneru. Trener ne može da ih menja ni briše. */
export default function PanelReviews() {
  const { data, error, reload } = useLoad(async () => {
    const trainer = await getOwnTrainer()
    return { trainer, reviews: await getReviews(trainer.id) }
  }, 'utisci')
  if (!data) return <Loading error={error} onRetry={reload} />

  const { trainer, reviews } = data
  return (
    <div className={panel.page}>
      <title>Utisci o meni | Pronađi se</title>
      <div className="container">
        <div className={panel.head}>
          <div>
            <h1>Utisci o meni</h1>
            <p>Ostavljaju ih tvoji klijenti, a objavljuju se posle provere.</p>
          </div>
          {trainer.review_count > 0 && <p><Stars rating={trainer.rating} /> {String(trainer.rating).replace('.', ',')} · ukupno {trainer.review_count}</p>}
        </div>
        {trainer.is_published ? <Reviews trainer={trainer} first={reviews} /> : (
          <div className={`${panel.card} ${panel.empty}`}>
            <p>Utisci se vide kada objaviš svoj trenerski profil.</p>
            <Link to="/trener/profil" className="button button-coral">Trenerski profil</Link>
          </div>
        )}
      </div>
    </div>
  )
}
