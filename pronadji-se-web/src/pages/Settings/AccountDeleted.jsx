import { Link } from 'react-router'
import AuthCard from '../Auth/AuthCard.jsx'
import auth from '../Auth/Auth.module.css'

export default function AccountDeleted() {
  return (
    <AuthCard title="Nalog je obrisan">
      <p className={auth.text}>Poslali smo potvrdu na tvoj email. Hvala ti što si deo treninga proveo/la sa nama.</p>
      <Link to="/" className="button button-coral">Nazad na početnu</Link>
    </AuthCard>
  )
}
