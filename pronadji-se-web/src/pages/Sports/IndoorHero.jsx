import { Link, NavLink } from 'react-router'
import Icon from '../../components/Icon.jsx'
import styles from './IndoorHero.module.css'

/** Vrh stranica Teretana i Kod kuće: prekidač između njih i veliki naslov. children: naslov */
export default function IndoorHero({ page, badge, text, children }) {
  return (
    <>
      <div className={styles.switch}>
        <div className="container">
          <span>Gde treniraš?</span>
          <nav aria-label="Gde treniraš?">
            <Place to="/sportovi/teretana" icon="tegic-sivi" active="tegic-beli">U teretani</Place>
            <Place to="/sportovi/kod-kuce" icon="kuca" active="kuca-bela">Kod kuće</Place>
          </nav>
        </div>
      </div>
      <section className={styles.hero}>
        <div className="container">
          <p className={styles.path}><Link to="/">Početna</Link> / {page}</p>
          <p className={styles.badge}><Icon name="knjiga" />{badge}</p>
          <h1>{children}</h1>
          <p className={styles.text}>{text}</p>
          <div className={styles.actions}>
            <a href="#osnove" className="button button-coral">Počni od osnova <Icon name="strelica-desno-bela" /></a>
            <a href="#novosti" className="button button-light">Novosti i objave</a>
          </div>
        </div>
      </section>
    </>
  )
}

function Place({ to, icon, active, children }) {
  return (
    <NavLink to={to}>
      {({ isActive }) => <><Icon name={isActive ? active : icon} />{children}</>}
    </NavLink>
  )
}
