import { Link } from 'react-router'
import styles from './PageHead.module.css'

/** Ljubičasto zaglavlje stranica Street workout i Trčanje. track: ukras u obliku atletske staze */
export default function PageHead({ title, text, track }) {
  return (
    <div className={`${styles.head} ${track ? styles.track : ''}`}>
      <div className="container">
        <p className={styles.path}><Link to="/">Početna</Link> / {title}</p>
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </div>
  )
}
