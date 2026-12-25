import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Icon from '../../components/Icon.jsx'
import { formatDate } from '../../format.js'
import { updateProfile } from '../../profileApi.js'
import { isBlank, wasSkipped } from '../Onboarding/firstEntry.js'
import BodyData from './BodyData.jsx'
import EditProfileModal from './EditProfileModal.jsx'
import FigureCard from './FigureCard.jsx'
import FirstSteps, { isNew } from './FirstSteps.jsx'
import GoalModal from './GoalModal.jsx'
import Loading from './Loading.jsx'
import MeasurementModal from './MeasurementModal.jsx'
import PersonalCard from './PersonalCard.jsx'
import ProfileSection from './ProfileSection.jsx'
import { useProfile } from './useProfile.js'
import styles from './Profile.module.css'

export default function Profile() {
  const { refresh } = useAuth()
  const { data, error, reload } = useProfile()
  const [modal, setModal] = useState(null) // null | 'edit' | 'measure' | 'goal'
  const close = () => setModal(null)

  // Link sa # (npr. /moj-profil#telesni-podaci) može da se otvori tek kad podaci stignu
  const { hash } = useLocation()
  const loaded = data !== null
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
  const changeFigure = async (figure) => {
    try {
      await updateProfile({ figure })
      await reload()
    } catch (problem) {
      alert(problem.message)
    }
  }
  const last = data.measurements[0]

  return (
    <>
      <title>Moj profil | Pronađi se</title>
      <ProfileHeader data={data} onEdit={() => setModal('edit')} />

      {isNew(data) && (
        <ProfileSection title="Prvi koraci" text="Još malo i sve je spremno za trening." theme="mint">
          <FirstSteps data={data} onMeasure={() => setModal('measure')} />
        </ProfileSection>
      )}

      <ProfileSection
        id="cilj"
        title="Lični podaci"
        text="Osnovne informacije o tebi. Ovde ih menjaš kad god želiš."
      >
        <div className={styles.row}>
          <FigureCard
            data={data}
            onFigure={changeFigure}
            onMeasure={() => setModal('measure')}
            onGoal={() => setModal('goal')}
            onChanged={reload}
          />
          <PersonalCard data={data} onEdit={() => setModal('edit')} onChanged={reload} />
        </div>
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

function ProfileHeader({ data, onEdit }) {
  const { profile, collaboration, measurements } = data
  const initials = (profile.first_name.slice(0, 1) + profile.last_name.slice(0, 1)).toUpperCase()
  return (
    <div className={styles.header}>
      <div className={`container ${styles.headerRow}`}>
        <span className={styles.photo} aria-hidden="true">{initials}</span>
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
          {measurements.length > 0 && (
            <Link to="/moj-profil/istorija" className={styles.historyButton}>
              <Icon name="grafikon" />
              Moja istorija napretka
              <Icon name="strelica-desno" />
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}
