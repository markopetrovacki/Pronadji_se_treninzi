import { useState } from 'react'
import { PARKS_PAGE_SIZE, decidePark, deleteParkImage, getAdminParks } from '../../adminApi.js'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { FormError } from '../../components/form/fields.jsx'
import ImageButton from '../../components/ImageButton.jsx'
import Stars from '../../components/Stars.jsx'
import { addParkImage } from '../../parksApi.js'
import { useLoad } from '../../useLoad.js'
import { PARKS_PAGE, googleMapsUrl, placeOf, positionOf } from '../Parks/parks.js'
import Loading from '../Profile/Loading.jsx'
import panel from '../TrainerPanel/Panel.module.css'
import { Page, useAdmin } from './AdminPanel.jsx'
import { Decision, Nothing, StatusTabs, useStatus } from './Moderation.jsx'
import ParkModal from './ParkModal.jsx'
import styles from './Admin.module.css'

const MAX_PHOTOS = 5 // isto kao na backendu (app/routers/parks.py)
const EMPTY = {
  pending: 'Nema novih predloga parkova.',
  approved: 'Još nema objavljenih parkova.',
  rejected: 'Nema odbijenih parkova.',
}

/** Link koji je korisnik poslao umesto adrese */
const linkOf = (park) => (/^https?:\/\//i.test(park.address ?? '') ? park.address : null)

export default function Parks() {
  const status = useStatus()
  const { summary, reloadSummary } = useAdmin()
  const [editing, setEditing] = useState(null) // null | 'new' | park koji se menja
  const { data, error, reload, setData } = useLoad(async () => {
    const items = await getAdminParks(status)
    return { status, items, more: items.length === PARKS_PAGE_SIZE }
  }, status)
  const refresh = () => Promise.all([reload(), reloadSummary()])
  const loadMore = async () => {
    const next = await getAdminParks(status, data.items.length)
    setData({ status, items: [...data.items, ...next], more: next.length === PARKS_PAGE_SIZE })
  }
  const ready = data?.status === status
  return (
    <Page
      title="Parkovi"
      text="Proveri podatke, dopuni šta nedostaje i objavi park na mapi."
      side={(
        <div className={panel.actions}>
          <StatusTabs status={status} waiting={summary.parks} />
          <button type="button" className="button button-coral" onClick={() => setEditing('new')}>+ Dodaj park</button>
        </div>
      )}
    >
      {!ready ? <Loading error={error} onRetry={reload} /> : !data.items.length ? <Nothing>{EMPTY[status]}</Nothing> : (
        <ul className={styles.list}>
          {data.items.map((park) => (
            <li key={park.id} className={panel.card}>
              <Park park={park} />
              <Photos park={park} onChanged={reload} />
              <Decision status={status} labels={{ approve: 'Objavi park', reject: status === 'approved' ? 'Skloni sa sajta' : 'Odbij' }} onDecide={async (approve) => { await decidePark(park.id, approve); await refresh() }}>
                <button type="button" className="button button-outline" onClick={() => setEditing(park)}>Izmeni podatke</button>
              </Decision>
            </li>
          ))}
        </ul>
      )}
      {ready && data.more && <button type="button" className={panel.link} onClick={loadMore}>Prikaži još</button>}
      {editing && (
        <ParkModal park={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={async () => { await refresh(); setEditing(null) }} />
      )}
    </Page>
  )
}

/** Prva slika se vidi na stranici parkova. */
function Photos({ park, onChanged }) {
  const [error, setError] = useState('')
  return (
    <div className={styles.photos}>
      {park.images.length > 0 && (
        <ul>
          {park.images.map((url) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer"><img src={url} alt={`Slika parka ${park.name}`} loading="lazy" /></a>
              <ConfirmButton question="Obrisati sliku?" onConfirm={async () => { await deleteParkImage(park.id, url); await onChanged() }}>Obriši</ConfirmButton>
            </li>
          ))}
        </ul>
      )}
      {park.images.length < MAX_PHOTOS && (
        <ImageButton className={panel.link} onError={setError} onImage={async (image) => { await addParkImage(park.id, image); await onChanged() }}>+ Dodaj sliku</ImageButton>
      )}
      <FormError>{error}</FormError>
    </div>
  )
}

function Park({ park }) {
  const light = { true: 'Ima osvetljenje', false: 'Nema osvetljenje', null: 'Osvetljenje: nije navedeno' }[park.has_lighting]
  return (
    <>
      <div className={styles.itemHead}>
        <div>
          <h2>{park.name}</h2>
          <p>{[park.city, placeOf(park)].filter(Boolean).join(' · ')}{park.submitted_name && ` · poslao/la: ${park.submitted_name}`}</p>
        </div>
        {park.rating !== null && <p className={styles.side}><Stars rating={park.rating} /></p>}
      </div>
      <ul className={styles.features}>
        {[...park.equipment, park.surface && `Podloga: ${park.surface.toLowerCase()}`, light].filter(Boolean).map((item) => <li key={item}>{item}</li>)}
      </ul>
      {park.description && <p className={styles.quote}>{park.description}</p>}
      <p className={styles.person}>
        <a href={linkOf(park) ?? googleMapsUrl(park)} target="_blank" rel="noopener noreferrer nofollow" className={panel.link}>Otvori lokaciju u mapama</a>
        {park.status === 'approved' && <a href={`${PARKS_PAGE}?park=${park.id}`} className={panel.link}>Vidi na sajtu</a>}
      </p>
      {!positionOf(park) && <p className={styles.warning}>Nema tačnu lokaciju, pa neće biti na mapi, samo u tabeli. Dodaj je preko „Izmeni podatke“.</p>}
    </>
  )
}
