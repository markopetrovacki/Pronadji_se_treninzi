import { useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import Stars from '../../components/Stars.jsx'
import { formatDate } from '../../format.js'
import { colorOf } from '../../trainers.js'
import { REVIEWS_PAGE, getReviews } from '../../trainersApi.js'
import styles from './Trainer.module.css'

/** Javni utisci klijenata, najnoviji prvi. first: prva strana, već učitana */
export default function Reviews({ trainer, first }) {
  const [reviews, setReviews] = useState(first)
  const [hasMore, setHasMore] = useState(first.length === REVIEWS_PAGE)
  const [error, setError] = useState('')

  const loadMore = async () => {
    setError('')
    try {
      const next = await getReviews(trainer.id, reviews.length)
      setReviews([...reviews, ...next])
      setHasMore(next.length === REVIEWS_PAGE)
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <section className={styles.card}>
      <h2>Utisci klijenata</h2>
      {reviews.length ? (
        <ul className={styles.reviews}>
          {reviews.map((review, index) => (
            <li key={index}>
              <span className={styles.author} style={{ background: colorOf(index + 1) }}>
                <Avatar name={review.author} />
              </span>
              <div>
                <p className={styles.who}>
                  <strong>{review.author}</strong>
                  <small>{formatDate(review.created_at)}</small>
                  <Stars rating={review.rating} />
                </p>
                {review.body && <p className={styles.text}>{review.body}</p>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>Još nema utisaka. Ostavljaju ih samo klijenti koji su radili sa trenerom.</p>
      )}
      {error && <p role="alert" className={styles.muted}>{error}</p>}
      {hasMore && <button type="button" className={styles.more} onClick={loadMore}>Prikaži još utisaka</button>}
    </section>
  )
}
