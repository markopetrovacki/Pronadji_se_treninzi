import { useState } from 'react'
import { useAuth } from '../auth.jsx'
import { deleteAvatar, saveAvatar } from '../profileApi.js'
import { fullName } from '../trainers.js'
import Avatar from './Avatar.jsx'
import ConfirmButton from './ConfirmButton.jsx'
import { FormError } from './form/fields.jsx'
import ImageButton from './ImageButton.jsx'
import styles from './ProfilePhoto.module.css'

/** Izbor slike prijavljenog korisnika. Čuva se odmah, bez dugmeta „Sačuvaj“. */
export default function ProfilePhoto({ help }) {
  const { user, refresh } = useAuth()
  const [error, setError] = useState('')
  return (
    <div className={styles.row}>
      <Avatar name={fullName(user)} url={user.avatar_url} className={styles.photo} />
      <div>
        <p className={styles.help}>{help}</p>
        <div className={styles.actions}>
          <ImageButton className="button button-outline button-small" onError={setError} onImage={async (image) => { await saveAvatar(image); await refresh() }}>
            {user.avatar_url ? 'Promeni sliku' : 'Dodaj sliku'}
          </ImageButton>
          {user.avatar_url && <ConfirmButton question="Ukloniti sliku?" confirm="Ukloni" onConfirm={async () => { await deleteAvatar(); await refresh() }}>Ukloni</ConfirmButton>}
        </div>
        <FormError>{error}</FormError>
      </div>
    </div>
  )
}
