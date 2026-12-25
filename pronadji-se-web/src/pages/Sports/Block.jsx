import styles from './Block.module.css'

/** Odeljak stranice: naslov, podnaslov i crvena linija. side: ono što stoji desno od naslova */
export default function Block({ id, theme = 'white', title, text, side, children }) {
  return (
    <section id={id} className={`${styles.block} ${styles[theme]}`}>
      <div className="container">
        <div className={styles.head}>
          <div>
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
          {side}
        </div>
        {children}
      </div>
    </section>
  )
}
