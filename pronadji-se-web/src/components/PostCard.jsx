import { Link } from 'react-router'
import { formatDate } from '../format.js'
import { SPORT_COLORS, SPORT_NAMES, coverOf, mainTag, readingTime, tagStyle } from '../posts.js'
import Icon from './Icon.jsx'
import styles from './PostCard.module.css'

/**
 * Kartica objave. Cela kartica je klikabilna, a link je samo naslov, da čitač ekrana pročita jedan link.
 * bySport: na slici piše sport (blog, gde su svi sportovi zajedno), a bez toga tema
 */
export default function PostCard({ post, bySport }) {
  const tag = mainTag(post)
  return (
    <article className={`${styles.card} ${bySport ? styles.bySport : ''}`}>
      <div className={styles.image}>
        <img src={coverOf(post)} alt="" loading="lazy" />
        {bySport
          ? <SportBadge slug={post.category.slug} />
          : tag && <span className={styles.badge} style={tagStyle(tag)}>{tag}</span>}
      </div>
      <div className={styles.body}>
        {bySport && tag && <p className={styles.tag}>{tag}</p>}
        <h3><Link to={`/blog/${post.slug}`}>{post.title}</Link></h3>
        {bySport ? (
          <p className={styles.meta}>{formatDate(post.published_at)} · {readingTime(post)}</p>
        ) : (
          <p className={`${styles.meta} ${styles.line}`}>
            <span><Icon name="kalendar-sivi" />{formatDate(post.published_at)}</span>
            <span><Icon name="sat-sivi" />{readingTime(post)}</span>
          </p>
        )}
        <span className={styles.more} aria-hidden="true">Pročitaj više <Icon name="strelica-koralna" /></span>
      </div>
    </article>
  )
}

export function SportBadge({ slug }) {
  return <span className={styles.badge} style={{ background: SPORT_COLORS[slug] ?? 'var(--purple)' }}>{SPORT_NAMES[slug] ?? slug}</span>
}

/** Tri kartice u redu, dve na tabletu, jedna na telefonu */
export function PostGrid({ children }) {
  return <div className={styles.grid}>{children}</div>
}
