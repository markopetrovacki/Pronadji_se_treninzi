import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { formatNumber } from '../../format.js'
import { getParks } from '../../parksApi.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import ParkMap from './ParkMap.jsx'
import ParkTable from './ParkTable.jsx'
import styles from './Parks.module.css'
import SelectedPark from './SelectedPark.jsx'
import SuggestPark from './SuggestPark.jsx'

const CITY_CHIPS = 5

/** Mapa, rang lista i predlaganje parkova. Izabrani park je u adresi: ?park=12 */
export default function Parks() {
  const { data, error, reload } = useLoad(getParks, 'parkovi')
  const [params, setParams] = useSearchParams()
  const [city, setCity] = useState('')
  const map = useRef(null)
  if (!data) return <Loading error={error} onRetry={reload} />

  const cities = Object.entries(Object.groupBy(data, (park) => park.city))
    .toSorted(([a, one], [b, two]) => two.length - one.length || a.localeCompare(b, 'sr-Latn'))
    .map(([name]) => name)
  const shown = data.filter((park) => !city || park.city === city)
  const selected = shown.find((park) => String(park.id) === params.get('park')) ?? shown[0]
  const rated = data.filter((park) => park.rating !== null)
  const average = rated.reduce((sum, park) => sum + park.rating, 0) / rated.length

  const select = (park) => setParams({ park: park.id }, { replace: true, preventScrollReset: true })
  const showOnMap = (park) => {
    setCity('')
    select(park)
    map.current?.scrollIntoView()
  }
  return (
    <>
      <title>Parkovi u Srbiji | Pronađi se</title>
      <div className="container">
        <div className={styles.hero}>
          <div>
            <p className={styles.path}><Link to="/">Početna</Link> / <Link to="/sportovi/street-workout">Street workout</Link> / Parkovi u Srbiji</p>
            <h1>Parkovi u Srbiji</h1>
            <p>Mapa i lista parkova za trening na otvorenom – sa opremom i ocenama. Lista se redovno dopunjuje, a park možeš da predložiš i ti.</p>
            {data.length > 0 && (
              <ul>
                <li>{count(data.length, 'park', 'parka', 'parkova')}</li>
                <li>{count(cities.length, 'grad', 'grada', 'gradova')}</li>
                {rated.length > 0 && <li>Prosečna ocena {formatNumber(average, 1)}</li>}
              </ul>
            )}
          </div>
          <div className={styles.actions}>
            <a href="#predlozi" className="button button-coral">Pošalji park</a>
            {data.length > 0 && <a href="#tabela" className="button button-light">Pogledaj tabelu</a>}
          </div>
        </div>
      </div>

      {data.length === 0 ? (
        <div className={`container ${styles.empty}`}>
          <h2>Prvi parkovi uskoro stižu</h2>
          <p>Znaš dobro mesto za trening? Pošalji nam ga ispod.</p>
        </div>
      ) : (
        <>
          <section ref={map} className={`container ${styles.mapSection}`}>
            <div className={styles.head}>
              <div>
                <h2>Mapa parkova</h2>
                <p>Klikni na pin da vidiš park. Broj na pinu je mesto na rang listi.</p>
              </div>
              <div className={styles.cities} role="group" aria-label="Grad">
                {['', ...cities.slice(0, CITY_CHIPS)].map((name) => (
                  <button key={name} type="button" aria-pressed={name === city} onClick={() => setCity(name)}>{name || 'Svi gradovi'}</button>
                ))}
              </div>
            </div>
            <div className={styles.map}>
              <ParkMap parks={shown} selected={selected} onSelect={select} />
              <SelectedPark key={selected.id} park={selected} onRated={reload} />
            </div>
          </section>
          <ParkTable parks={data} cities={cities} selected={selected} onShow={showOnMap} />
        </>
      )}
      <SuggestPark />
    </>
  )
}
