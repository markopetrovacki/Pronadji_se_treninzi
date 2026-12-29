import { useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { VIDEOS } from './videos.js'
import styles from './Videos.module.css'

/** '1:40' → 100 */
const secondsOf = (time) => time.split(':').reduce((all, part) => all * 60 + Number(part), 0)

/** Oznaka videa iz bilo kog YouTube linka, ili null kada link nije sa YouTube-a */
const youtubeId = (link) => link.match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)?.[1] ?? null

/** „Video uputstvo“: jedan po jedan video, strelice levo i desno i poglavlja. */
export default function Videos() {
  const [index, setIndex] = useState(0)
  const [start, setStart] = useState(null) // sekund od kog se pušta; null dok video stoji
  const item = VIDEOS[index]
  const many = VIDEOS.length > 1

  const show = (next) => {
    setIndex((next + VIDEOS.length) % VIDEOS.length)
    setStart(null)
  }

  return (
    <div role="group" aria-roledescription="galerija" aria-label="Video uputstva">
      <div className={styles.columns}>
        <div className={styles.player}>
          {start === null
            ? <Poster item={item} onPlay={() => setStart(0)} />
            : <Player key={`${index}-${start}`} item={item} start={start} />}
          {many && (
            <>
              <button type="button" className={styles.previous} onClick={() => show(index - 1)} aria-label="Prethodni video"><Icon name="strelica-desno-bela" size={20} /></button>
              <button type="button" className={styles.next} onClick={() => show(index + 1)} aria-label="Sledeći video"><Icon name="strelica-desno-bela" size={20} /></button>
            </>
          )}
        </div>
        <div className={styles.chapters}>
          <h3>Poglavlja</h3>
          <ol>
            {item.chapters.map(([time, title], number) => (
              <li key={title}>
                {item.video
                  ? <button type="button" onClick={() => setStart(secondsOf(time))}><span>{time}</span>{title}</button>
                  : <p><span>{number + 1}</span>{title}</p>}
              </li>
            ))}
          </ol>
          {!item.video && <small>Video uputstvo stiže uskoro – do tada prati korake iznad.</small>}
        </div>
      </div>
      {many && (
        <div className={styles.dots}>
          {VIDEOS.map((video, number) => (
            <button key={video.title} type="button" aria-label={`Video ${number + 1}: ${video.title}`} aria-current={number === index} onClick={() => show(number)} />
          ))}
          <span aria-live="polite">{index + 1} od {VIDEOS.length}</span>
        </div>
      )}
    </div>
  )
}

function Poster({ item, onPlay }) {
  return (
    <div className={styles.poster} style={{ backgroundImage: `linear-gradient(#2b22389e, #2b22389e), url('${item.poster}')` }}>
      <p>Pronađi se · Uputstvo</p>
      <h3>{item.title}</h3>
      {item.video
        ? <button type="button" className={styles.play} onClick={onPlay} aria-label={`Pusti video: ${item.title}`}><Icon name="pusti" size={34} /></button>
        : <strong className={styles.soon}>Video uskoro stiže</strong>}
      {item.video && item.duration && <span className={styles.duration}>{item.duration}</span>}
    </div>
  )
}

/** YouTube se učitava tek posle klika, pa pre toga ne dobija podatke o posetiocu. */
function Player({ item, start }) {
  const id = youtubeId(item.video)
  if (!id) return <video src={`${item.video}#t=${start}`} controls autoPlay playsInline aria-label={item.title} />
  return (
    <iframe
      src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&start=${start}`}
      title={item.title}
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  )
}
