import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import RequireUser from './components/RequireUser.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import ConfirmEmail from './pages/Auth/ConfirmEmail.jsx'
import ForgotPassword from './pages/Auth/ForgotPassword.jsx'
import GoogleReturn from './pages/Auth/GoogleReturn.jsx'
import GuestOnly from './pages/Auth/GuestOnly.jsx'
import Login from './pages/Auth/Login.jsx'
import NewPassword from './pages/Auth/NewPassword.jsx'
import Register from './pages/Auth/Register.jsx'
import History from './pages/History/History.jsx'
import Home from './pages/Home/Home.jsx'
import Onboarding from './pages/Onboarding/Onboarding.jsx'
import Profile from './pages/Profile/Profile.jsx'

/** Na novoj stranici ide na vrh, a kod linka sa # do tog dela stranice. */
function ScrollManager() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <GoogleReturn />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/prijava" element={<GuestOnly><Login /></GuestOnly>} />
          <Route path="/registracija/:type?" element={<Register />} />
          <Route path="/potvrdi-email" element={<ConfirmEmail />} />
          <Route path="/zaboravljena-lozinka" element={<ForgotPassword />} />
          <Route path="/nova-lozinka" element={<NewPassword />} />
          <Route path="/prvi-unos" element={<RequireUser><Onboarding /></RequireUser>} />
          <Route path="/moj-profil" element={<RequireUser><Profile /></RequireUser>} />
          <Route path="/moj-profil/istorija" element={<RequireUser><History /></RequireUser>} />
          {/* Ovu adresu imaju obaveštenja o cilju */}
          <Route path="/moj-profil/ciljevi" element={<Navigate to="/moj-profil#cilj" replace />} />
          {/* Nove stranice dodajemo iznad ovog reda */}
          <Route path="*" element={<ComingSoon />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
