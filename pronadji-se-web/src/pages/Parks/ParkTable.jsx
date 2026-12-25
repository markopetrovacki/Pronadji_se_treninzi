import { useState } from 'react'
import { FilterSelect, SearchField } from '../../components/filters.jsx'
import { count } from '../../training.js'
import { plain } from '../../text.js'
import styles from './ParkTable.module.css'
import { placeOf } from './parks.js'
import { Rating } from './SelectedPark.jsx'

const STEP = 10
const RATINGS = ['4', '3', '2'].map((value) => [value, `${value}+`])
const LIGHT = [['da', 'Ima'], ['ne', 'Nema']]
const SORTS = [['ime', 'Po imenu'], ['grad', 'Po gradu']]
const NO_FILTERS = { search: '', city: '', equipment: '', rating: '', light: '', sort: '' }

const byText = (name) => (a, b) => a[name].localeCompare(b[name], 'sr-Latn')

/** Rang lista svih parkova. onShow: prikaži park na mapi */
export default function ParkTable({ parks, cities, selected, onShow }) {
  const [filters, setFilters] = useState(NO_FILTERS)
  const [limit, setLimit] = useState(STEP)
  const { search, city, equipment, rating, light, sort } = filters
  const set = (name) => (value) => {
    setFilters({ ...filters, [name]: value })
    setLimit(STEP)
  }

  const words = plain(search).split(/\s+/)
  const found = parks.filter((park) => {
    const text = plain(`${park.name} ${park.city} ${placeOf(park)}`)
    return words.every((word) => text.includes(word))
      && (!city || park.city === city)
      && (!equipment || park.equipment.includes(equipment))
      && (!rating || park.rating >= Number(rating))
      && (!light || park.has_lighting === (light === 'da'))
  })
  if (sort === 'ime') found.sort(byText('name'))
  if (sort === 'grad') found.sort(byText('city'))
  const allEquipment = [...new Set(parks.flatMap((park) => park.equipment))].toSorted((a, b) => a.localeCompare(b, 'sr-Latn'))
  const options = (values) => values.map((value) => [value, value])

  return (
    <section id="tabela" className={styles.section}>
      <div className="container">
        <div className={styles.head}>
          <div>
            <h2>Parkovi za trening na otvorenom</h2>
            <p>Osnovni podaci, lokacija i ocena svakog parka.</p>
          </div>
          <a href="#predlozi" className="button button-purple">+ Dodaj park</a>
        </div>
        <div className={styles.filters}>
          <SearchField label="Pretraži park ili grad" placeholder="Pretraži park ili grad..." value={search} onChange={set('search')} />
          <FilterSelect label="Grad" all="Svi" options={options(cities.toSorted((a, b) => a.localeCompare(b, 'sr-Latn')))} value={city} onChange={set('city')} />
          <FilterSelect label="Oprema" all="Sva" options={options(allEquipment)} value={equipment} onChange={set('equipment')} />
          <FilterSelect label="Ocena" all="Sve" options={RATINGS} value={rating} onChange={set('rating')} />
          <FilterSelect label="Osvetljenje" all="Svejedno" options={LIGHT} value={light} onChange={set('light')} />
          <FilterSelect label="Sortiraj" all="Najbolje ocenjeni" options={SORTS} value={sort} onChange={set('sort')} last />
        </div>

        {found.length === 0 ? (
          <div className={styles.empty}>
            <h3>Nema parka za ovaj izbor</h3>
            <button type="button" className="button button-outline" onClick={() => setFilters(NO_FILTERS)}>Prikaži sve parkove</button>
          </div>
        ) : (
          <div className={styles.box}>
            <table>
              <thead>
                <tr>
                  <th scope="col">#</th><th scope="col">Slika</th><th scope="col">Park</th><th scope="col">Grad</th>
                  <th scope="col">Oprema</th><th scope="col">Podloga</th><th scope="col">Svetlo</th><th scope="col">Ocena</th>
                </tr>
              </thead>
              <tbody>
                {found.slice(0, limit).map((park) => (
                  <tr key={park.id} className={park.id === selected?.id ? styles.current : undefined}>
                    <td className={styles.rank}><span>{park.rank}</span></td>
                    <td className={styles.photo}>{park.images[0] ? <img src={park.images[0]} alt="" loading="lazy" /> : <span />}</td>
                    <td className={styles.name}>
                      <strong>{park.name}</strong>
                      {placeOf(park) && <small>{placeOf(park)}</small>}
                      <button type="button" aria-label={`Prikaži na mapi: ${park.name}`} onClick={() => onShow(park)}>Prikaži na mapi</button>
                      {park.submitted_name && <small>Poslao/la: {park.submitted_name}</small>}
                    </td>
                    <td className={styles.city}>{park.city}</td>
                    <td className={styles.equipment}>{park.equipment.join(' · ') || '—'}</td>
                    <td data-label="Podloga">{park.surface ?? '—'}</td>
                    <td data-label="Svetlo">
                      {park.has_lighting === null ? '—' : <span className={park.has_lighting ? styles.yes : styles.no}>{park.has_lighting ? 'Da' : 'Ne'}</span>}
                    </td>
                    <td className={styles.rating}><Rating park={park} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className={styles.foot}>
              <p role="status">Prikazano {Math.min(limit, found.length)} od {count(found.length, 'parka', 'parka', 'parkova')}</p>
              {found.length > limit && <button type="button" onClick={() => setLimit(limit + STEP)}>Učitaj još parkova</button>}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
