import { Component } from 'react'

/**
 * Kada u nekoj stranici dođe do greške, prikazuje poruku umesto potpuno belog ekrana.
 * page: adresa stranice; greška nestaje kada se pređe na drugu
 */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidUpdate(before) {
    if (this.state.failed && before.page !== this.props.page) this.setState({ failed: false })
  }

  render() {
    if (!this.state.failed) return this.props.children
    // Običan link, a ne Link: stranica se učitava iz početka
    return (
      <section className="container" role="alert" style={{ padding: '120px 0', textAlign: 'center' }}>
        <h1 style={{ fontSize: 36 }}>Nešto nije u redu</h1>
        <p style={{ margin: '12px 0 28px', color: 'var(--muted)', fontSize: 18 }}>
          Stranica nije mogla da se prikaže. Osveži je, a ako se ponovi, javi nam se.
        </p>
        <button type="button" className="button button-coral" onClick={() => window.location.reload()}>Osveži stranicu</button>
        <p style={{ marginTop: 20 }}><a href="/" style={{ color: 'var(--purple)', fontWeight: 500 }}>Nazad na početnu</a></p>
      </section>
    )
  }
}
