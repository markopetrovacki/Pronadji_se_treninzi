import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useMatch } from 'react-router'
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
import Messages from './pages/Messages/Messages.jsx'
import Notifications from './pages/Messages/Notifications.jsx'
import Plan from './pages/Plan/Plan.jsx'
import SuggestedPlans from './pages/Plan/SuggestedPlans.jsx'
import Loading from './pages/Profile/Loading.jsx'
import Profile from './pages/Profile/Profile.jsx'
import Requests from './pages/Requests/Requests.jsx'
import AccountDeleted from './pages/Settings/AccountDeleted.jsx'
import SendRequest from './pages/Trainers/SendRequest.jsx'
import Trainer from './pages/Trainers/Trainer.jsx'
import Trainers from './pages/Trainers/Trainers.jsx'
import Trainings from './pages/Training/Trainings.jsx'
import { usePhone } from './usePhone.js'

// Učitavaju se tek kada zatrebaju, da bi se ostatak sajta otvarao brže
const Blog = lazy(() => import('./pages/Blog/Blog.jsx'))
const EditWorkout = lazy(() => import('./pages/Workout/EditWorkout.jsx'))
const Gym = lazy(() => import('./pages/Sports/Gym.jsx'))
const HomeTraining = lazy(() => import('./pages/Sports/HomeTraining.jsx'))
const Onboarding = lazy(() => import('./pages/Onboarding/Onboarding.jsx'))
const Parks = lazy(() => import('./pages/Parks/Parks.jsx'))
const Post = lazy(() => import('./pages/Blog/Post.jsx'))
const Running = lazy(() => import('./pages/Sports/Running.jsx'))
const SavedPosts = lazy(() => import('./pages/Blog/SavedPosts.jsx'))
const Search = lazy(() => import('./pages/Search/Search.jsx'))
const Settings = lazy(() => import('./pages/Settings/Settings.jsx'))
const StreetWorkout = lazy(() => import('./pages/Sports/StreetWorkout.jsx'))
const TrainerPanel = lazy(() => import('./pages/TrainerPanel/TrainerPanel.jsx'))
const Workout = lazy(() => import('./pages/Workout/Workout.jsx'))

/** Na novoj stranici ide na vrh, a kod linka sa # do tog dela stranice. */
function ScrollManager() {
  const { pathname, hash, state } = useLocation()
  useEffect(() => {
    // Izbor razgovora ili zahteva iz liste pored ne pomera stranicu
    if (state?.keepScroll) return
    if (!hash) {
      window.scrollTo(0, 0)
      return
    }
    const show = () => {
      const target = document.getElementById(hash.slice(1))
      target?.scrollIntoView()
      return Boolean(target)
    }
    if (show()) return
    // Stranica se još učitava: sačekaj da se taj deo pojavi, najviše nekoliko sekundi
    const observer = new MutationObserver(() => show() && observer.disconnect())
    observer.observe(document.body, { childList: true, subtree: true })
    const timer = setTimeout(() => observer.disconnect(), 5000)
    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [pathname, hash])
  return null
}

export default function App() {
  const phone = usePhone()
  // Na telefonu evidencija treninga i razgovor imaju svoju traku na vrhu, bez menija i footera
  const workout = useMatch('/moj-plan/trening/:id')
  const chat = useMatch('/poruke/:id')
  const trainerChat = useMatch('/trener/poruke/:id')
  const fullScreen = phone && (workout || chat || trainerChat)
  return (
    <>
      <ScrollManager />
      <GoogleReturn />
      {!fullScreen && <Header />}
      <main>
        <Suspense fallback={<Loading />}>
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
            <Route path="/moj-plan" element={<RequireUser><Plan /></RequireUser>} />
            <Route path="/moj-plan/treninzi/:id?" element={<RequireUser><Trainings /></RequireUser>} />
            <Route path="/moj-plan/gotovi" element={<RequireUser><SuggestedPlans /></RequireUser>} />
            <Route path="/moj-plan/trening/:id" element={<RequireUser><Workout /></RequireUser>} />
            <Route path="/moj-plan/trening/:id/izmena" element={<RequireUser><EditWorkout /></RequireUser>} />
            <Route path="/treneri" element={<Trainers />} />
            <Route path="/treneri/:id" element={<Trainer />} />
            <Route path="/treneri/:id/zahtev" element={<RequireUser><SendRequest /></RequireUser>} />
            <Route path="/moji-zahtevi" element={<RequireUser><Requests /></RequireUser>} />
            {/* Ovu adresu imaju obaveštenja o odgovoru trenera */}
            <Route path="/moj-plan/trener" element={<Navigate to="/moji-zahtevi" replace />} />
            <Route path="/trener/*" element={<RequireUser><TrainerPanel /></RequireUser>} />
            <Route path="/poruke/:id?" element={<RequireUser><Messages /></RequireUser>} />
            <Route path="/obavestenja" element={<RequireUser><Notifications /></RequireUser>} />
            <Route path="/podesavanja" element={<RequireUser><Settings /></RequireUser>} />
            <Route path="/nalog-obrisan" element={<AccountDeleted />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/blog/:slug" element={<Post />} />
            <Route path="/sacuvane-objave" element={<RequireUser><SavedPosts /></RequireUser>} />
            <Route path="/pretraga" element={<Search />} />
            <Route path="/sportovi/teretana" element={<Gym />} />
            <Route path="/sportovi/kod-kuce" element={<HomeTraining />} />
            <Route path="/sportovi/street-workout" element={<StreetWorkout />} />
            <Route path="/sportovi/street-workout/parkovi" element={<Parks />} />
            <Route path="/sportovi/trcanje" element={<Running />} />
            {/* Nove stranice dodajemo iznad ovog reda */}
            <Route path="*" element={<ComingSoon />} />
          </Routes>
        </Suspense>
      </main>
      {!fullScreen && <Footer />}
    </>
  )
}
