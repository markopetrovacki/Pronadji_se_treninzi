import { Route, Routes } from 'react-router'
import ComingSoon from '../ComingSoon.jsx'
import Messages from '../Messages/Messages.jsx'
import Notifications from '../Messages/Notifications.jsx'
import ClientPage from './ClientPage.jsx'
import Clients from './Clients.jsx'
import ClientView from './ClientView.jsx'
import ClientWorkout from './ClientWorkout.jsx'
import FormerClients from './FormerClients.jsx'
import Overview from './Overview.jsx'
import Panel from './Panel.jsx'
import PanelRequests from './PanelRequests.jsx'
import PanelReviews from './PanelReviews.jsx'
import PanelTrainings from './PanelTrainings.jsx'
import TrainerProfile from './TrainerProfile.jsx'

/** Sve stranice ispod /trener */
export default function TrainerPanel() {
  return (
    <Routes>
      <Route element={<Panel />}>
        <Route index element={<Overview />} />
        <Route path="klijenti" element={<Clients />} />
        <Route path="klijenti/:id" element={<ClientPage />} />
        <Route path="klijenti/:id/pregled" element={<ClientView />} />
        <Route path="treninzi" element={<PanelTrainings />} />
        <Route path="klijenti/:id/trening/:workoutId" element={<ClientWorkout />} />
        <Route path="bivsi-klijenti" element={<FormerClients />} />
        <Route path="zahtevi/:id?" element={<PanelRequests />} />
        <Route path="poruke/:id?" element={<Messages trainer />} />
        <Route path="obavestenja" element={<Notifications trainer />} />
        <Route path="utisci" element={<PanelReviews />} />
        <Route path="profil" element={<TrainerProfile />} />
      </Route>
      <Route path="*" element={<ComingSoon />} />
    </Routes>
  )
}
