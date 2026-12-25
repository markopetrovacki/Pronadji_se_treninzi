import { Navigate, useSearchParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { safePath } from '../../authApi.js'

/** Posle prijave: trener ide na svoj panel, a ostali na svoj profil. */
export const homeOf = (user) => (user.is_trainer ? '/trener' : '/moj-profil')

/**
 * Ko je već prijavljen ne vidi prijavu, nego ide dalje.
 * /prijava?dalje=/moj-plan vraća korisnika tamo odakle je došao.
 */
export default function GuestOnly({ children }) {
  const { user } = useAuth()
  const [params] = useSearchParams()
  if (!user) return children
  return <Navigate to={safePath(params.get('dalje')) || homeOf(user)} replace />
}
