import { Link } from 'react-router'
import { EMAIL } from '../../navigation.js'
import styles from './About.module.css'

const VALUES = [
  ['Znanje za svakoga', 'Besplatno i razumljivo'],
  ['Navike, ne brza rešenja', 'Napredak koji traje'],
  ['Zajednica', 'Korisnici i treneri zajedno'],
]

export default function About() {
  return (
    <>
      <title>O nama | Pronađi se</title>
      <div className="container">
        <div className={styles.hero}>
          <p className={styles.path}><Link to="/">Početna</Link> / O nama</p>
          <h1>O nama</h1>
          <p>Ko stoji iza platforme Pronađi se, zašto je nastala i kuda ide.</p>
        </div>
      </div>

      <section className={styles.story}>
        <div className="container">
          <div className={styles.head}>
            <h2>Naša priča</h2>
            <p>Kako je nastala ideja o platformi Pronađi se.</p>
          </div>
          <div className={styles.columns}>
            <div className={styles.text}>
              <p>Pronađi se je nastao iz jednostavne želje: da znanje o treningu bude dostupno svima, bez obzira na to da li treniraš u teretani, kod kuće, u parku ili na stazi.</p>
              <p>Iza sajta stoji osoba koja je završila Fakultet tehničkih nauka u Novom Sadu i voli da trenira, pa je dve stvari koje voli da radi spojila u jednu: programiranje i trening.</p>
              <p>Cilj je širenje pozitivne svesti o treningu, zdrave navike i napredak koji traje. Zato ovde na istom mestu praviš svoj plan, pratiš šta si odradio/la i, ako želiš, nalaziš trenera.</p>
              <ul className={styles.values}>
                {VALUES.map(([title, text]) => <li key={title}><strong>{title}</strong>{text}</li>)}
              </ul>
            </div>
            <img src="/slike/o-nama.webp" width={1600} height={1200} alt="Šaljiv crtež teretane u kojoj se trenira i programira: jedan diže šipku sa laptopom u krilu, drugi trči i kuca kod, a trener navija megafonom" />
          </div>
        </div>
      </section>

      <section className={`container ${styles.contact}`}>
        <div>
          <h2>Javi nam se</h2>
          <p>Imaš pitanje, predlog ili znaš park koji treba da dodamo? Piši na <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
        </div>
        <Link to="#podeli-misljenje" className="button button-coral">Podeli svoje mišljenje</Link>
      </section>
    </>
  )
}
