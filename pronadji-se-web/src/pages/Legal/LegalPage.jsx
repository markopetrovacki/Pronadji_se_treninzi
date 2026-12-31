import styles from './Legal.module.css'

/**
 * Izgled za Politiku privatnosti i Uslove korišćenja.
 * sections: [{ id, title, content }]; brojevi i sadržaj sa strane prave se sami
 */
export default function LegalPage({ title, intro, sections }) {
  return (
    <div className={styles.page}>
      <title>{`${title} | Pronađi se`}</title>
      <div className="container">
        <h1>{title}</h1>
        <p className={styles.date}>Poslednja izmena: {UPDATED}</p>
        <div className={styles.columns}>
          <nav className={styles.menu} aria-label="Na ovoj strani">
            <h2>Na ovoj strani</h2>
            <ol>{sections.map((item, index) => <li key={item.id}><a href={`#${item.id}`}>{index + 1}. {item.title}</a></li>)}</ol>
          </nav>
          <div className={styles.text}>
            <p className={styles.intro}>{intro}</p>
            {sections.map((item, index) => (
              <section key={item.id} id={item.id}>
                <h2>{index + 1}. {item.title}</h2>
                {item.content}
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Kada promeniš tekst, promeni i ovaj datum. Za važnu izmenu povećaj i DOCUMENT_VERSION u app/config.py.
const UPDATED = '30.12.2026.'

/** Ime i prezime (ili firma) i adresa onoga ko vodi sajt. Dok je prazno, stranice upućuju na „O nama“. */
export const OWNER = 'Marko Petrovački'
