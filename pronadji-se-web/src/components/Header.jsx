import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth.jsx'
import { PAGES, SPORTS, userLinks } from '../navigation.js'
import styles from './Header.module.css'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const fullName = (user) => `${user.first_name} ${user.last_name}`.trim()
const initials = (user) => (user.first_name.slice(0, 1) + user.last_name.slice(0, 1)).toUpperCase()

/** Padajući meni: zatvara se klikom sa strane, tasterom Escape i prelaskom na drugu stranicu. */
function useDropdown() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onPointer = (event) => !ref.current?.contains(event.target) && setOpen(false)
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return { open, setOpen, ref }
}

function Search({ inputRef }) {
  const navigate = useNavigate()
  const submit = (event) => {
    event.preventDefault()
    const text = new FormData(event.currentTarget).get('search').trim()
    if (text) navigate(`/blog?search=${encodeURIComponent(text)}`)
  }
  return (
    <form role="search" className={styles.search} onSubmit={submit}>
      <Icon name="lupa" size={18} />
      <input
        ref={inputRef}
        name="search"
        type="search"
        aria-label="Pretraga"
        placeholder="Pretraži vežbe, planove i članke..."
      />
    </form>
  )
}

function SportsMenu() {
  const { open, setOpen, ref } = useDropdown()
  const active = useLocation().pathname.startsWith('/sportovi')
  return (
    <div ref={ref} className={styles.dropdown}>
      <button
        type="button"
        className={`${styles.navItem} ${active ? styles.active : ''}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.withArrow}>
          Sportovi
          <span className={open ? styles.flipped : undefined}>
            <Icon name="strelica-svetla" size={16} />
          </span>
        </span>
      </button>
      {open && (
        <ul className={`${styles.panel} ${styles.sportsPanel}`}>
          {SPORTS.map((sport) => (
            <li key={sport.to}>
              <Link to={sport.to} className={styles.sport}>
                <span className={styles.dot} style={{ background: sport.color }} />
                <span>
                  <strong>{sport.label}</strong>
                  <small>{sport.text}</small>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function UserMenu({ user, onLogout }) {
  const { open, setOpen, ref } = useDropdown()
  return (
    <div ref={ref} className={styles.dropdown}>
      <button
        type="button"
        className={`${styles.profile} ${open ? styles.profileOpen : ''}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.avatar} aria-hidden="true">{initials(user)}</span>
        <span className={styles.name}>{fullName(user)}</span>
        <span className={open ? styles.flipped : undefined}>
          <Icon name="strelica-svetla" size={16} />
        </span>
      </button>
      {open && (
        <div className={`${styles.panel} ${styles.userPanel}`}>
          <p className={styles.who}>
            <strong>{fullName(user)}</strong>
            <small>{user.email}</small>
          </p>
          <ul>
            {userLinks(user).map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.logout} onClick={onLogout}>
            Odjavi se
          </button>
        </div>
      )}
    </div>
  )
}

/** Meni za telefon i tablet, preko celog ekrana. */
function MobileMenu({ focusSearch, onClose, onLogout }) {
  const { user } = useAuth()
  const dialogRef = useRef(null)
  const searchRef = useRef(null)
  const [sportsOpen, setSportsOpen] = useState(true)
  const { pathname, search } = useLocation()
  const openedAt = useRef(pathname + search)

  useEffect(() => {
    // Pravi dialog: browser sam zadržava fokus u meniju i zatvara ga na Escape
    if (!dialogRef.current.open) dialogRef.current.showModal()
    if (focusSearch) searchRef.current?.focus()
  }, [focusSearch])

  useEffect(() => {
    if (openedAt.current !== pathname + search) onClose()
  }, [pathname, search, onClose])

  useEffect(() => {
    // Na širokom ekranu ovaj meni ne postoji, pa ga zatvaramo kad se prozor proširi
    const wide = window.matchMedia('(min-width: 1200px)')
    wide.addEventListener('change', onClose)
    return () => wide.removeEventListener('change', onClose)
  }, [onClose])

  const links = PAGES.filter((page) => page.to !== '/o-nama')
  // Klik na stranicu na kojoj već jesi samo zatvara meni
  const closeOnLink = (event) => event.target.closest('a') && onClose()

  return (
    <dialog
      ref={dialogRef}
      className={styles.mobileMenu}
      aria-label="Meni"
      onClose={onClose}
      onClick={closeOnLink}
    >
      <div className={styles.mobileTop}>
        <Logo />
        <button type="button" className={styles.round} aria-label="Zatvori meni" onClick={onClose}>
          <Icon name="zatvori-meni" size={22} />
        </button>
      </div>
      <Search inputRef={searchRef} />
      <nav aria-label="Glavni meni">
        <ul className={styles.mobileNav}>
          {links.map((page) => (
            <li key={page.to}>
              <NavLink to={page.to} end={page.to === '/'}>{page.label}</NavLink>
            </li>
          ))}
          <li>
            <button
              type="button"
              aria-expanded={sportsOpen}
              onClick={() => setSportsOpen(!sportsOpen)}
            >
              Sportovi
              <span className={sportsOpen ? undefined : styles.flipped}>
                <Icon name="strelica-gore" size={18} />
              </span>
            </button>
          </li>
          {sportsOpen && (
            <li>
              <ul className={styles.mobileSports}>
                {SPORTS.map((sport) => (
                  <li key={sport.to}>
                    <NavLink to={sport.to}>
                      <span className={styles.dot} style={{ background: sport.color }} />
                      {sport.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </li>
          )}
          <li>
            <NavLink to="/o-nama">O nama</NavLink>
          </li>
        </ul>
      </nav>
      {user ? (
        <div className={styles.mobileUser}>
          <p className={styles.mobileWho}>
            <span className={styles.avatar} aria-hidden="true">{initials(user)}</span>
            <span>
              <strong>{fullName(user)}</strong>
              <small>{user.email}</small>
            </span>
          </p>
          <ul>
            {userLinks(user).map((link) => (
              <li key={link.to}>
                <Link to={link.to}>{link.label}</Link>
              </li>
            ))}
          </ul>
          <button type="button" className={styles.logout} onClick={onLogout}>
            Odjavi se
          </button>
        </div>
      ) : (
        <Link to="/prijava" className={styles.mobileLogin}>
          <Icon name="korisnik" size={18} />
          Prijavi se
        </Link>
      )}
    </dialog>
  )
}

export default function Header() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  // null = zatvoren, 'menu' ili 'search' = otvoren
  const [mobile, setMobile] = useState(null)
  const closeMobile = useRef(() => setMobile(null)).current

  const onLogout = async () => {
    try {
      // Prvo na početnu, jer bi zaštićena stranica gosta odmah poslala na prijavu
      closeMobile()
      navigate('/')
      await logout()
    } catch (error) {
      alert(error.message)
    }
  }

  return (
    <header className={styles.header}>
      <div className={`container ${styles.bar}`}>
        <Logo />

        <nav className={styles.nav} aria-label="Glavni meni">
          {PAGES.map((page) => (
            <span key={page.to} className={styles.slot}>
              {page.to === '/o-nama' && <SportsMenu />}
              <NavLink
                to={page.to}
                end={page.to === '/'}
                className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
              >
                {page.label}
              </NavLink>
            </span>
          ))}
        </nav>

        <div className={styles.desktopSearch}>
          <Search />
        </div>

        <div className={styles.user}>
          {user && <UserMenu user={user} onLogout={onLogout} />}
          {user === null && (
            <Link to="/prijava" className={styles.login}>
              <Icon name="korisnik" size={18} />
              Prijavi se
            </Link>
          )}
        </div>

        <div className={styles.mobileButtons}>
          <button
            type="button"
            className={styles.round}
            aria-label="Pretraga"
            onClick={() => setMobile('search')}
          >
            <Icon name="lupa-telefon" size={22} />
          </button>
          {user ? (
            <Link to="/moj-profil" className={styles.avatar} aria-label="Moj profil">
              {initials(user)}
            </Link>
          ) : (
            <Link
              to="/prijava"
              className={`${styles.round} ${styles.roundCoral}`}
              aria-label="Prijavi se"
            >
              <Icon name="korisnik" size={18} />
            </Link>
          )}
          <button
            type="button"
            className={styles.round}
            aria-label="Otvori meni"
            onClick={() => setMobile('menu')}
          >
            <Icon name="meni" size={22} />
          </button>
        </div>
      </div>

      {mobile && (
        <MobileMenu
          focusSearch={mobile === 'search'}
          onClose={closeMobile}
          onLogout={onLogout}
        />
      )}
    </header>
  )
}
