import { Suspense, lazy, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useMatch, useParams } from 'react-router'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Footer from './components/Footer.jsx'
import Header from './components/Header.jsx'
import RequireUser from './components/RequireUser.jsx'
import BlogGate from './pages/Blog/BlogGate.jsx'
import NotFound from './pages/NotFound.jsx'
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
import Loading from './pages/Profile/Loading.jsx'
import Profile from './pages/Profile/Profile.jsx'
import Requests from './pages/Requests/Requests.jsx'
import AccountDeleted from './pages/Settings/AccountDeleted.jsx'
import SendRequest from './pages/Trainers/SendRequest.jsx'
import Trainer from './pages/Trainers/Trainer.jsx'
import Trainers from './pages/Trainers/Trainers.jsx'
import { trainingsPage } from './pages/Training/trainingsPage.js'
import { usePhone } from './usePhone.js'

// Učitavaju se tek kada zatrebaju, da bi se ostatak sajta otvarao brže
const Admin = lazy(() => import('./pages/Admin/Admin.jsx'))
const About = lazy(() => import('./pages/About/About.jsx'))
const Blog = lazy(() => import('./pages/Blog/Blog.jsx'))
const EditWorkout = lazy(() => import('./pages/Workout/EditWorkout.jsx'))
const Gym = lazy(() => import('./pages/Sports/Gym.jsx'))
const HomeTraining = lazy(() => import('./pages/Sports/HomeTraining.jsx'))
const Onboarding = lazy(() => import('./pages/Onboarding/Onboarding.jsx'))
const Privacy = lazy(() => import('./pages/Legal/Privacy.jsx'))
const Terms = lazy(() => import('./pages/Legal/Terms.jsx'))
const Parks = lazy(() => import('./pages/Parks/Parks.jsx'))
const PlanGuide = lazy(() => import('./pages/PlanGuide/PlanGuide.jsx'))
const Post = lazy(() => import('./pages/Blog/Post.jsx'))
const Running = lazy(() => import('./pages/Sports/Running.jsx'))
const SavedPosts = lazy(() => import('./pages/Blog/SavedPosts.jsx'))
const Search = lazy(() => import('./pages/Search/Search.jsx'))
const Settings = lazy(() => import('./pages/Settings/Settings.jsx'))
const StreetWorkout = lazy(() => import('./pages/Sports/StreetWorkout.jsx'))
const Support = lazy(() => import('./pages/Support/Support.jsx'))
const TrainerPanel = lazy(() => import('./pages/TrainerPanel/TrainerPanel.jsx'))
const Workout = lazy(() => import('./pages/Workout/Workout.jsx'))

/** Na novoj stranici ide na vrh, a kod linka sa # do tog dela stranice. */
function ScrollManager() {
  const { pathname, hash, state, key } = useLocation()
  // Izbor razgovora ili zahteva iz liste pored ne pomera stranicu
  const keep = Boolean(state?.keepScroll)

  useEffect(() => {
    if (!keep && !hash) window.scrollTo(0, 0)
  }, [pathname])

  // key: isti link može da se klikne i drugi put
  useEffect(() => {
    if (keep || !hash) return
    const show = () => document.getElementById(hash.slice(1))?.scrollIntoView()
    show()
    // Delovi stranice se još učitavaju i guraju ostalo nadole, pa se mesto ispravlja
    // dok se visina ne smiri ili dok korisnik sam ne pomeri stranicu
    const observer = new ResizeObserver(show)
    observer.observe(document.body)
    const stop = () => observer.disconnect()
    const timer = setTimeout(stop, 4000)
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown']
    events.forEach((name) => window.addEventListener(name, stop, { passive: true }))
    return () => {
      clearTimeout(timer)
      stop()
      events.forEach((name) => window.removeEventListener(name, stop))
    }
  }, [pathname, hash, key])
  return null
}

/** Stare adrese: /moj-plan/treninzi, /moj-plan/treninzi/novi i /moj-plan/treninzi/12 */
function OldTrainings() {
  const { id } = useParams()
  return <Navigate to={trainingsPage(id)} replace />
}

export default function App() {
  const phone = usePhone()
  const { pathname } = useLocation()
  // Na telefonu evidencija treninga i razgovor imaju svoju traku na vrhu, bez menija i footera
  const workout = useMatch('/moj-plan/trening/:id')
  const chat = useMatch('/poruke/:id')
  const trainerChat = useMatch('/trener/poruke/:id')
  const adminChat = useMatch('/admin/pitanja/:id')
  const fullScreen = phone && (workout || chat || trainerChat || adminChat)
  return (
    <>
      <ScrollManager />
      <GoogleReturn />
      {!fullScreen && <Header />}
      <main>
        <ErrorBoundary page={pathname}>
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
            <Route path="/moj-plan" element={<PlanGuide />} />
            <Route path="/moj-plan/kalendar" element={<RequireUser><Plan /></RequireUser>} />
            {/* Moji treninzi su sada deo Mog plana treninga */}
            <Route path="/moj-plan/treninzi/:id?" element={<OldTrainings />} />
            <Route path="/moj-plan/trening/:id" element={<RequireUser><Workout /></RequireUser>} />
            <Route path="/moj-plan/trening/:id/izmena" element={<RequireUser><EditWorkout /></RequireUser>} />
            <Route path="/treneri" element={<Trainers />} />
            <Route path="/treneri/:id" element={<Trainer />} />
            <Route path="/treneri/:id/zahtev" element={<RequireUser><SendRequest /></RequireUser>} />
            <Route path="/moji-zahtevi" element={<RequireUser><Requests /></RequireUser>} />
            {/* Ovu adresu imaju obaveštenja o odgovoru trenera */}
            <Route path="/moj-plan/trener" element={<Navigate to="/moji-zahtevi" replace />} />
            <Route path="/trener/*" element={<RequireUser><TrainerPanel /></RequireUser>} />
            <Route path="/admin/*" element={<RequireUser><Admin /></RequireUser>} />
            <Route path="/podrska" element={<RequireUser><Support /></RequireUser>} />
            <Route path="/poruke/:id?" element={<RequireUser><Messages /></RequireUser>} />
            <Route path="/obavestenja" element={<RequireUser><Notifications /></RequireUser>} />
            <Route path="/podesavanja" element={<RequireUser><Settings /></RequireUser>} />
            <Route path="/nalog-obrisan" element={<AccountDeleted />} />
            <Route path="/blog" element={<BlogGate><Blog /></BlogGate>} />
            <Route path="/blog/:slug" element={<BlogGate><Post /></BlogGate>} />
            <Route path="/sacuvane-objave" element={<RequireUser><SavedPosts /></RequireUser>} />
            <Route path="/pretraga" element={<Search />} />
            <Route path="/sportovi/teretana" element={<Gym />} />
            <Route path="/sportovi/kod-kuce" element={<HomeTraining />} />
            <Route path="/sportovi/street-workout" element={<StreetWorkout />} />
            <Route path="/sportovi/street-workout/parkovi" element={<Parks />} />
            <Route path="/sportovi/trcanje" element={<Running />} />
            <Route path="/o-nama" element={<About />} />
            <Route path="/politika-privatnosti" element={<Privacy />} />
            <Route path="/uslovi-koriscenja" element={<Terms />} />
            {/* Nove stranice dodajemo iznad ovog reda */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      {!fullScreen && <Footer />}
    </>
  )
}
