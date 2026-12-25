/** Dok se podaci učitavaju, ili ako nisu stigli. */
export default function Loading({ error, onRetry }) {
  return (
    <div className="container" style={{ minHeight: '60vh', padding: '96px 0', textAlign: 'center' }}>
      {error ? (
        <div role="alert">
          <p style={{ marginBottom: 20, fontSize: 18 }}>{error}</p>
          <button type="button" className="button button-coral" onClick={onRetry}>
            Pokušaj ponovo
          </button>
        </div>
      ) : (
        <p role="status" style={{ color: 'var(--muted)', fontSize: 18 }}>Učitavam...</p>
      )}
    </div>
  )
}
