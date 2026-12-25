import { Link } from 'react-router'

/** Privremeno: prikazuje se za svaku stranicu koju još nismo napravili. */
export default function ComingSoon() {
  return (
    <section className="container" style={{ padding: '120px 0', textAlign: 'center' }}>
      <title>U pripremi | Pronađi se</title>
      <h1 style={{ fontSize: 36 }}>Ova stranica je u pripremi</h1>
      <p style={{ margin: '12px 0 28px', color: 'var(--muted)', fontSize: 18 }}>
        Uskoro stiže i ovaj deo sajta.
      </p>
      <Link to="/" className="button button-coral">Nazad na početnu</Link>
    </section>
  )
}
