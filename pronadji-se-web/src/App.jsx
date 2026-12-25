import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import ComingSoon from './pages/ComingSoon.jsx'
import ConfirmEmail from './pages/Auth/ConfirmEmail.jsx'
import ForgotPassword from './pages/Auth/ForgotPassword.jsx'
import GoogleReturn from './pages/Auth/GoogleReturn.jsx'
import GuestOnly from './pages/Auth/GuestOnly.jsx'
import Login from './pages/Auth/Login.jsx'
import NewPassword from './pages/Auth/NewPassword.jsx'
import Register from './pages/Auth/Register.jsx'
import Home from './pages/Home/Home.jsx'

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
          {/* Nove stranice dodajemo iznad ovog reda */}
          <Route path="*" element={<ComingSoon />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
