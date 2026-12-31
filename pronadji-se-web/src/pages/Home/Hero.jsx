import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import styles from './Hero.module.css'

const SECTIONS = [
  { to: '/moj-plan', title: 'Moj plan', text: 'Napravi plan ili treniraj uz trenera', image: 'moj-plan', color: '#f65050', phone: '#c9302f' },
  { to: '/blog', title: 'Blog', text: 'Smernice za kuću i teretanu', image: 'teretana', color: '#0088ff', phone: '#0067c5' },
  { to: '/sportovi/street-workout', title: 'Street workout', text: 'Osnove, benefiti i saveti', image: 'street-workout', color: '#4f378a', phone: '#4f378a' },
  { to: '/sportovi/trcanje', title: 'Trčanje', text: 'Benefiti i zanimljivosti', image: 'trcanje', color: '#997c00', phone: '#7a6200' },
]

export default function Hero() {
  return (
    <section className={styles.section}>
      <div className={`container ${styles.hero}`}>
        <div className={styles.text}>
          <span className={styles.badge}>Plan treninga + lični trener</span>
          <h1>Pronađi se kroz pokret</h1>
          <p>Napravi sopstveni plan treninga ili treniraj uz ličnog trenera, u istom prozoru.</p>
          <div className={styles.buttons}>
            <Link to="/moj-plan" className="button button-coral">Napravi svoj plan</Link>
            <Link to="/treneri" className={`button button-light ${styles.second}`}>
              Treniraj sa trenerom
            </Link>
          </div>
        </div>

        {/* Slike samo ukrašavaju, isti linkovi su odmah ispod */}
        <div className={styles.images} aria-hidden="true">
          {SECTIONS.map((section, index) => (
            <div
              key={section.to}
              className={styles.image}
              style={{ backgroundImage: `url(/slike/${section.image}.webp)` }}
            >
              <div>
                <i style={{ background: section.color }} />
                <small>0{index + 1}</small>
                {section.title}
              </div>
            </div>
          ))}
        </div>
        <img className={styles.phoneImage} src="/slike/trcanje.webp" alt="" />
      </div>

      <ul className={`container ${styles.tiles}`}>
        {SECTIONS.map((section, index) => (
          <li key={section.to}>
            <Link to={section.to} style={{ '--tile': section.color, '--tile-phone': section.phone }}>
              <small>0{index + 1}</small>
              <strong>{section.title}</strong>
              <span>{section.text}</span>
              <span className={styles.arrow}><Icon name="desno" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
