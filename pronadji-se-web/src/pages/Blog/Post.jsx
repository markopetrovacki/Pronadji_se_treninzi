import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { getPost, savePost, unsavePost } from '../../blogApi.js'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import PostCard, { PostGrid } from '../../components/PostCard.jsx'
import { dayOf, fullDate } from '../../dates.js'
import { SPORT_NAMES, coverOf, mainTag, readingTime, tagStyle } from '../../posts.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import Block from '../Sports/Block.jsx'
import PlanCta from '../Sports/PlanCta.jsx'
import styles from './Post.module.css'
import PostText, { headingsOf } from './PostText.jsx'

export default function Post() {
  const { slug } = useParams()
  const { user } = useAuth()
  // Posle prijave se učitava ponovo, da se vidi da li je objava već sačuvana
  const { data, error, reload } = useLoad(async () => ({ post: await getPost(slug), slug }), `${slug} ${user?.id}`)

  if (!data || (data.slug !== slug && !error)) return <Loading error={error} onRetry={reload} />
  if (error) return <Loading error={error} onRetry={reload} />
  if (!data.post) return <Missing />
  // key: druga objava kreće ispočetka, bez stanja prethodne
  return <Article key={slug} post={data.post} />
}

function Missing() {
  return (
    <div className={`container ${styles.missing}`}>
      <title>Objava nije pronađena | Pronađi se</title>
      <h1>Ova objava ne postoji</h1>
      <p>Možda je premeštena ili obrisana.</p>
      <Link to="/blog" className="button button-coral">Pogledaj sve objave</Link>
    </div>
  )
}

function Article({ post }) {
  const sport = post.category.slug
  const sportPage = `/sportovi/${sport}`
  const tag = mainTag(post)
  const author = post.author_details
  return (
    <>
      <title>{`${post.title} | Pronađi se`}</title>
      {post.excerpt && <meta name="description" content={post.excerpt} />}
      <article className="container">
        <header className={styles.head}>
          <nav className={styles.path} aria-label="Putanja">
            <Link to="/blog">Blog</Link>
            <Icon name="putanja" />
            <Link to={sportPage}>{SPORT_NAMES[sport] ?? post.category.name}</Link>
            <Icon name="putanja" />
            <span>{post.title}</span>
          </nav>
          <Link to="/blog" className={styles.back}><Icon name="nazad-koralna" />Nazad na sve objave</Link>
          {tag && <span className={styles.tag} style={tagStyle(tag)}>{tag}</span>}
          <h1>{post.title}</h1>
          {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
          <div className={styles.row}>
            <ul className={styles.facts}>
              <li className={styles.author}>
                <Avatar name={author?.name ?? 'Pronađi se'} url={author?.avatar_url} className={styles.avatar} />
                <span><strong>{author?.name ?? 'Tim Pronađi se'}</strong><small>{author?.trainer_id ? 'personalni trener' : 'autor objave'}</small></span>
              </li>
              <li><Icon name="datum" />{fullDate(dayOf(post.published_at))}</li>
              <li><Icon name="citanje" />{readingTime(post)}</li>
            </ul>
            <Actions post={post} />
          </div>
        </header>

        <div className={styles.top}>
          <img src={coverOf(post)} alt="" className={styles.cover} />
          <aside>
            <Contents headings={headingsOf(post.body)} />
            <div className={styles.plan}>
              <h2>Pronađi svoj plan</h2>
              <p>Izaberi cilj i broj treninga nedeljno, pa napravi plan koji ti odgovara.</p>
              <Link to="/moj-plan" className="button button-coral">Kreiraj plan <Icon name="strelica-desno-bela" /></Link>
            </div>
          </aside>
        </div>

        <div id="uvod" className={styles.body}>
          <PostText body={post.body} />
          {post.tags.length > 0 && (
            <ul className={styles.tags} aria-label="Teme">
              {post.tags.map((name) => (
                <li key={name}><Link to={`/blog?tema=${encodeURIComponent(name)}`}>#{name.toLowerCase().replaceAll(' ', '')}</Link></li>
              ))}
            </ul>
          )}
          {author?.trainer_id && <Author author={author} />}
        </div>

        {(post.previous || post.next) && (
          <nav className={styles.neighbours} aria-label="Druge objave">
            {post.previous && (
              <Link to={`/blog/${post.previous.slug}`}>
                <small><Icon name="nazad-koralna" />Prethodna objava</small>{post.previous.title}
              </Link>
            )}
            {post.next && (
              <Link to={`/blog/${post.next.slug}`} className={styles.next}>
                <small>Sledeća objava<Icon name="strelica-koralna" /></small>{post.next.title}
              </Link>
            )}
          </nav>
        )}
      </article>

      {post.related.length > 0 && (
        <Block
          theme="mint"
          title="Slične objave"
          text="Još tekstova koji će ti pomoći da treniraš pametnije."
          side={<Link to="/blog" className={styles.all}>Sve objave <Icon name="strelica-koralna" /></Link>}
        >
          <PostGrid>{post.related.map((item) => <PostCard key={item.id} post={item} />)}</PostGrid>
        </Block>
      )}
      <PlanCta sport={sport} />
    </>
  )
}

/** Sadržaj objave. Crvena oznaka stoji uz deo na koji je korisnik poslednji put kliknuo. */
function Contents({ headings }) {
  const { hash } = useLocation()
  if (!headings.length) return null
  const active = decodeURIComponent(hash.slice(1)) || 'uvod'
  return (
    <nav className={styles.contents} aria-labelledby="sadrzaj">
      <h2 id="sadrzaj"><Icon name="sadrzaj" />Sadržaj</h2>
      <ul>
        {[{ id: 'uvod', text: 'Uvod' }, ...headings].map((item, index) => (
          <li key={index}>
            <Link to={`#${item.id}`} replace aria-current={item.id === active ? 'true' : undefined} onClick={() => document.getElementById(item.id)?.scrollIntoView()}>{item.text}</Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Actions({ post }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(post.is_saved)
  const [note, setNote] = useState('')

  const toggle = async () => {
    if (!user) {
      navigate(`/prijava?dalje=/blog/${post.slug}`)
      return
    }
    setSaved(!saved)
    try {
      await (saved ? unsavePost(post.id) : savePost(post.id))
      setNote(saved ? 'Objava više nije sačuvana.' : 'Sačuvano. Naći ćeš je u meniju, u delu Sačuvane objave.')
    } catch (error) {
      setSaved(saved)
      setNote(error.message)
    }
  }
  const share = async () => {
    const url = window.location.href.split('#')[0]
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setNote('Link je kopiran.')
    } catch (error) {
      // AbortError: korisnik je sam zatvorio prozor za deljenje
      if (error.name !== 'AbortError') setNote('Link nije kopiran. Kopiraj ga iz adrese na vrhu.')
    }
  }
  return (
    <div className={styles.actions}>
      <button type="button" className="button button-dark" aria-pressed={saved} onClick={toggle}>
        <Icon name="sacuvaj" />{saved ? 'Sačuvano' : 'Sačuvaj objavu'}
      </button>
      <button type="button" className="button button-dark" onClick={share}><Icon name="podeli" />Podeli</button>
      <p role="status">{note}</p>
    </div>
  )
}

function Author({ author }) {
  // Prvi pasus opisa sa trenerskog profila je dovoljan
  const bio = author.bio?.split('\n').find((line) => line.trim())
  return (
    <section className={styles.aboutAuthor}>
      <Avatar name={author.name} url={author.avatar_url} className={styles.bigAvatar} />
      <div>
        <small>O autoru</small>
        <h2>{author.name}</h2>
        {bio && <p>{bio}</p>}
        <Link to={`/treneri/${author.trainer_id}`}>Pogledaj profil trenera <Icon name="strelica-koralna" /></Link>
      </div>
    </section>
  )
}
