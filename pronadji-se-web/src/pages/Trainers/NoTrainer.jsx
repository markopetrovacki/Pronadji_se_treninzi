import { Link } from 'react-router'

export default function NoTrainer() {
  return (
    <div className="container" style={{ minHeight: '60vh', padding: '96px 0', textAlign: 'center' }}>
      <title>Trener nije pronađen | Pronađi se</title>
      <h1 style={{ marginBottom: 8, fontSize: 30 }}>Ovaj profil više nije dostupan</h1>
      <p style={{ marginBottom: 24, color: 'var(--muted)', fontSize: 17 }}>Trener je možda sakrio profil, ili link nije ispravan.</p>
      <Link to="/treneri" className="button button-coral">Svi treneri</Link>
    </div>
  )
}
