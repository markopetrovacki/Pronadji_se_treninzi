import styles from './HowTo.module.css'

const STEPS = [
  { title: 'Napravi nalog', text: 'Da bi kreirao/la svoj plan treninga, prvo je potrebno da napraviš nalog.' },
  { title: 'Unesi lične podatke', text: 'Popuni osnovne podatke o sebi:', fields: ['Ime', 'Prezime', 'Datum rođenja', 'Kilaža', 'Visina', 'Telefon', 'Cilj treninga'] },
  { title: 'Unesi telesna merenja', text: 'Za vizuelni prikaz svog stanja unesi sledeće vrednosti:', fields: ['Visina', 'Telesna masa', 'Obim ramena', 'Obim grudi', 'Obim struka', 'Obim kukova', 'Obim ruku', 'Obim butina', 'Obim lista'] },
  { title: 'Napravi svoj plan', text: 'Sam/a sebi složi plan treninga – dane, vežbe i obim koji ti najviše odgovaraju.' },
  { title: 'Upiši odrađen trening', text: 'Posle svakog treninga upiši koliko si serija i ponavljanja uradio/la od svake vežbe. Tako statistika ostaje tačna i kvalitetna.' },
  { title: 'Prati dijagrame', text: 'Dijagrami ti pokazuju napredak kroz vreme – mere, snagu i redovnost treninga.' },
  { title: 'Dodaj nova merenja', badge: 'Svakih 1–3 meseca', text: 'Da bi ceo sistem funkcionisao, nova merenja dodaj na svakih mesec dana. Može i na 2 ili 3 meseca, ali ne ređe od toga.', style: 'important' },
  { title: 'Uživaj u progresu', text: 'Prati celu statistiku, ne odustaj i uživaj u svakom koraku napretka.', style: 'last' },
]

/** Osam koraka od naloga do napretka. */
export default function HowTo() {
  return (
    <ol className={styles.steps}>
      {STEPS.map(({ title, text, fields, badge, style }, index) => (
        <li key={title} className={styles[style]}>
          <p className={styles.number}>0{index + 1}{badge && <span>{badge}</span>}</p>
          <h3>{title}</h3>
          <p>{text}</p>
          {fields && <ul>{fields.map((field) => <li key={field}>{field}</li>)}</ul>}
        </li>
      ))}
    </ol>
  )
}
