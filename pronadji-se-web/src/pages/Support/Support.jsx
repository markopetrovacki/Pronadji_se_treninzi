import UserNav from '../../components/UserNav.jsx'
import { getTeamMessages, markTeamRead, writeToTeam } from '../../messagesApi.js'
import { usePhone } from '../../usePhone.js'
import page from '../Messages/Messages.module.css'
import SupportChat from './SupportChat.jsx'

/** Pitanja korisnika za tim sajta. Odgovara administrator, na stranici /admin/pitanja. */
export default function Support() {
  const phone = usePhone()
  return (
    <>
      <title>Pitaj tim | Pronađi se</title>
      <UserNav />
      <div className={page.page}>
        <div className="container">
          <div className={page.head}>
            <div>
              <h1>Pitaj tim</h1>
              <p>Nešto ne radi ili ti nije jasno? Piši nam ovde. Kada odgovorimo, stiže ti obaveštenje.</p>
            </div>
          </div>
          <SupportChat
            id="moja-pitanja"
            title="Tim Pronađi se"
            text="Za pitanja o sajtu i nalogu. O treningu piši svom treneru."
            empty="Napiši svoje pitanje. Ako nešto ne radi, napiši i na kojoj stranici."
            phone={phone}
            load={getTeamMessages}
            onSend={writeToTeam}
            markRead={markTeamRead}
          />
        </div>
      </div>
    </>
  )
}
