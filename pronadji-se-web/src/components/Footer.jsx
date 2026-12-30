import { Link } from 'react-router'
import { EMAIL, LEGAL, PAGES, SOCIAL, SPORTS } from '../navigation.js'
import FeedbackForm from './FeedbackForm.jsx'
import styles from './Footer.module.css'
import Logo from './Logo.jsx'

function Column({ title, links }) {
  return (
    <div>
      <h3>{title}</h3>
      <ul>
        {links.map((link) => (
          <li key={link.to}><Link to={link.to}>{link.label}</Link></li>
        ))}
      </ul>
    </div>
  )
}

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className="container">
        <div className={styles.main}>
          <div className={styles.brand}>
            <Logo />
            <p>
              Platforma za planiranje treninga, istraživanje različitih sportskih aktivnosti i
              praćenje ličnog napretka.
            </p>
            <ul className={styles.social}>
              {SOCIAL.map(({ short, name, url }) => (
                <li key={short}>
                  {url ? (
                    <a href={url} target="_blank" rel="noreferrer" aria-label={name}>{short}</a>
                  ) : (
                    <span aria-hidden="true">{short}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <nav className={styles.links} aria-label="Brzi linkovi">
            <h2>Brzi linkovi</h2>
            <div className={styles.columns}>
              <Column title="Stranice" links={PAGES} />
              <Column title="Sportovi" links={SPORTS} />
            </div>
          </nav>
          <div className={styles.feedback}><FeedbackForm /></div>
        </div>
        <div className={styles.bottom}>
          <p>© {new Date().getFullYear()} PRONAĐI SE. Sva prava zadržana.</p>
          <ul>
            <li><Link to="/podrska">Pitaj tim</Link></li>
            <li><a href={`mailto:${EMAIL}`}>{EMAIL}</a></li>
            {LEGAL.map((link) => <li key={link.to}><Link to={link.to}>{link.label}</Link></li>)}
          </ul>
        </div>
      </div>
    </footer>
  )
}
