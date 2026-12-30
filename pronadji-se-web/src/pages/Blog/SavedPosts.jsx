import { useState } from 'react'
import { Link } from 'react-router'
import { getSavedPosts } from '../../blogApi.js'
import PostCard, { PostGrid } from '../../components/PostCard.jsx'
import UserNav from '../../components/UserNav.jsx'
import { BLOG_READY } from '../../navigation.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import styles from './Blog.module.css'

const STEP = 12

/** Objave koje je korisnik sačuvao za kasnije; poslednja sačuvana je prva. */
export default function SavedPosts() {
  const [limit, setLimit] = useState(STEP)
  // Traži se jedna više, da se zna da li ima još
  const { data, error, reload } = useLoad(() => getSavedPosts(Math.min(limit + 1, 200)), limit)
  if (!data) return <Loading error={error} onRetry={reload} />
  return (
    <>
      <title>Sačuvane objave | Pronađi se</title>
      <UserNav />
      <div className={`container ${styles.saved}`}>
        <h1>Sačuvane objave</h1>
        {data.length === 0 ? (
          <div className={styles.empty}>
            <h2>Još nemaš sačuvanih objava</h2>
            <p>{BLOG_READY ? '' : 'Prve objave uskoro stižu. '}Kad naiđeš na tekst koji želiš da pročitaš kasnije, izaberi „Sačuvaj objavu“.</p>
            {BLOG_READY && <Link to="/blog" className="button button-coral">Otvori blog</Link>}
          </div>
        ) : (
          <div className={styles.list}>
            <PostGrid>{data.slice(0, limit).map((post) => <PostCard key={post.id} post={post} bySport />)}</PostGrid>
          </div>
        )}
        {data.length > limit && (
          <button type="button" className={`button button-outline ${styles.more}`} onClick={() => setLimit(limit + STEP)}>Prikaži još</button>
        )}
      </div>
    </>
  )
}
