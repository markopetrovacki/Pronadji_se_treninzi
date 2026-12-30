import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import { formatDate } from '../../format.js'
import { useLoad } from '../../useLoad.js'
import { isBlank, wasSkipped } from '../Onboarding/firstEntry.js'
import BodyData from './BodyData.jsx'
import EditProfileModal from './EditProfileModal.jsx'
import FigureCard from './FigureCard.jsx'
import FirstSteps, { isNew } from './FirstSteps.jsx'
import GoalModal from './GoalModal.jsx'
import HistoryCard from './HistoryCard.jsx'
import Loading from './Loading.jsx'
import MeasurementModal from './MeasurementModal.jsx'
import PersonalCard from './PersonalCard.jsx'
import PlanWeek from './PlanWeek.jsx'
import ProfileSection from './ProfileSection.jsx'
import Progress, { hasProgress } from './Progress.jsx'
import Statistics from './Statistics.jsx'
import { loadTraining } from './ownTraining.js'
import { useProfile } from './useProfile.js'
import styles from './Profile.module.css'

export default function Profile() {
  const { user, refresh } = useAuth()
  const { data, error, reload } = useProfile()
  const training = useLoad(loadTraining, 'treninzi')
  const [modal, setModal] = useState(null) // null | 'edit' | 'measure' | 'goal'
  const close = () => setModal(null)

  // Link sa # (npr. /moj-profil#telesni-podaci) može da se otvori tek kad podaci stignu
  const { hash } = useLocation()
  const loaded = data !== null && (training.data !== null || Boolean(training.error))
  useEffect(() => {
    if (loaded && hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [loaded, hash])

  if (!data) return <Loading error={error} onRetry={reload} />
  // Potpuno nov nalog prvo prolazi kroz prvi unos
  if (isBlank(data) && !wasSkipped()) return <Navigate to="/prvi-unos" replace />

  const saveAndClose = async () => {
    await reload()
    close()
  }
  const last = data.measurements[0]

  return (
    <>
      <title>Moj profil | Pronađi se</title>
      <ProfileHeader data={data} photo={user.avatar_url} trainer={user.is_trainer} onEdit={() => setModal('edit')} />

      {isNew(data) && (
        <ProfileSection title="Prvi koraci" text="Još malo i sve je spremno za trening." theme="mint">
          <FirstSteps data={data} onMeasure={() => setModal('measure')} />
        </ProfileSection>
      )}

      <ProfileSection
        id="cilj"
        title="Lični podaci"
        text="Osnovne informacije o tebi. Menjaš ih dugmetom „Izmeni profil“ na vrhu stranice."
      >
        <div className={styles.row}>
          <FigureCard
            data={data}
            onMeasure={() => setModal('measure')}
            onGoal={() => setModal('goal')}
            onChanged={reload}
          />
          <PersonalCard data={data} onChanged={reload} />
        </div>
      </ProfileSection>

      <ProfileSection
        id="plan"
        title="Moj plan treninga"
        text="Tvoj trenutni plan i realizacija za ovu nedelju."
        theme="mint"
        action={<Link to="/moj-plan/kalendar" className={styles.openPlan}>Otvori moj plan <Icon name="strelica-desno-bela" /></Link>}
      >
        {training.data
          ? <PlanWeek data={data} workouts={training.data.workouts} />
          : <TrainingState error={training.error} onRetry={training.reload} />}
      </ProfileSection>

      <ProfileSection
        id="telesni-podaci"
        title="Moji telesni podaci"
        text={last
          ? `Osnovni podaci o tvom telu. Poslednje merenje: ${formatDate(last.measured_on)}`
          : 'Osnovni podaci o tvom telu.'}
        theme={last ? 'mint' : 'white'}
      >
        <BodyData data={data} onMeasure={() => setModal('measure')} />
      </ProfileSection>

      {training.data && (training.data.totals.done > 0 || training.data.workouts.length > 0) && (
        <ProfileSection id="statistika" title="Moja statistika treninga" text="Prati svoju aktivnost i realizaciju plana treninga.">
          <Statistics {...training.data} />
        </ProfileSection>
      )}

      {hasProgress(data) && (
        <ProfileSection id="napredak" title="Moj napredak" text="Prati kako se tvoje telo i rezultati menjaju tokom vremena." theme="mint">
          <Progress data={data} onGoal={() => setModal('goal')} onMeasure={() => setModal('measure')} />
        </ProfileSection>
      )}
      {last && <HistoryCard measurements={data.measurements} totals={training.data?.totals} />}

      {modal === 'edit' && (
        <EditProfileModal
          data={data}
          onClose={close}
          onSaved={async () => {
            await refresh() // ime u headeru
            await saveAndClose()
          }}
        />
      )}
      {modal === 'measure' && <MeasurementModal data={data} onClose={close} onSaved={saveAndClose} />}
      {modal === 'goal' && <GoalModal data={data} onClose={close} onChanged={reload} />}
    </>
  )
}

/** Ostatak profila radi i dok treninzi ne stignu */
function TrainingState({ error, onRetry }) {
  if (!error) return <p role="status" className={styles.state}>Učitavam treninge...</p>
  return <p role="alert" className={styles.state}>{error} <button type="button" onClick={onRetry}>Pokušaj ponovo</button></p>
}

function ProfileHeader({ data, photo, trainer, onEdit }) {
  const { profile, collaboration, measurements } = data
  return (
    <div className={styles.header}>
      <div className={`container ${styles.headerRow}`}>
        <Avatar name={`${profile.first_name} ${profile.last_name}`.trim()} url={photo} className={styles.photo} />
        <div className={styles.identity}>
          <p className={styles.kicker}>Moj profil</p>
          <h1>
            {`${profile.first_name} ${profile.last_name}`.trim()}
            {profile.username && <small>@{profile.username}</small>}
          </h1>
          <ul>
            <li>Član od {formatDate(profile.member_since)}</li>
            <li>{collaboration ? `Trener: ${collaboration.trainer_name}` : 'Bez trenera'}</li>
          </ul>
          <p className={styles.motto}>Nastavi da radiš na svojim ciljevima i prati rezultate.</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.editButton} onClick={onEdit}>
            <Icon name="olovka" />
            Izmeni profil
          </button>
          <Link to="/moj-plan/kalendar" className={styles.historyButton}>
            <Icon name="kalendar" size={18} />
            Moj plan treninga
            <Icon name="strelica-desno" />
          </Link>
          {measurements.length > 0 && (
            <Link to="/moj-profil/istorija" className={styles.historyButton}>
              <Icon name="grafikon" />
              Moja istorija napretka
              <Icon name="strelica-desno" />
            </Link>
          )}
          {trainer && (
            <Link to="/trener" className={styles.historyButton}>
              <Icon name="klijenti" size={20} />
              Trenerski panel
              <Icon name="strelica-desno" />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
