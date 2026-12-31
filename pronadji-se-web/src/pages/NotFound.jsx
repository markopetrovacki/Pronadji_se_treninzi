import { Link } from 'react-router'

/** Prikazuje se za svaku adresu koja ne postoji. */
export default function NotFound() {
  return (
    <section className="container" style={{ padding: '120px 0', textAlign: 'center' }}>
      <title>Stranica ne postoji | Pronađi se</title>
      <meta name="robots" content="noindex" />
      <h1 style={{ fontSize: 36 }}>Ova stranica ne postoji</h1>
      <p style={{ margin: '12px 0 28px', color: 'var(--muted)', fontSize: 18 }}>
        Možda je adresa pogrešno upisana ili je stranica uklonjena.
      </p>
      <Link to="/" className="button button-coral">Nazad na početnu</Link>
    </section>
  )
}
