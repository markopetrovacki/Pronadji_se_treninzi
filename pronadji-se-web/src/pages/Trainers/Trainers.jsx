import { useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { getCities, getSpecialties } from '../../authApi.js'
import { FilterSelect, Pages, SearchField } from '../../components/filters.jsx'
import { AREA_COLORS, years } from '../../trainers.js'
import { getTrainers, getTrainersSummary } from '../../trainersApi.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import KgLadder from './KgLadder.jsx'
import TrainerCard from './TrainerCard.jsx'
import styles from './Trainers.module.css'

const PAGE_SIZE = 9
// Redosled je drugačiji kad god neko otvori sajt, ali ostaje isti dok lista po njemu
const SEED = Math.floor(Math.random() * 1_000_000)

const MODES = [['uzivo', 'Uživo'], ['online', 'Online']]
const EXPERIENCE = ['2', '5', '10'].map((value) => [value, `Bar ${years(Number(value))}`])
const FREE = [['da', 'Prima klijente']]
const SORTS = [['iskustvo', 'Iskustvo'], ['ocena', 'Ocena'], ['ime', 'Ime']]
const SORT_VALUES = { iskustvo: 'experience', ocena: 'rating', ime: 'name' }

const byName = (items) => items.toSorted((a, b) => a.name.localeCompare(b.name, 'sr-Latn'))
const isNumber = (text) => (/^\d{1,9}$/.test(text) ? text : '')

/** Javna lista trenera. Filteri su u adresi, pa link može da se pošalje ili sačuva. */
export default function Trainers() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const list = useRef(null)
  const get = (name) => params.get(name) ?? ''
  const page = Math.max(Number(isNumber(get('strana'))) || 1, 1)

  const filters = {
    search: get('ime').slice(0, 80),
    city_id: isNumber(get('grad')),
    specialty_id: isNumber(get('oblast')),
    online: { uzivo: 'false', online: 'true' }[get('nacin')],
    min_years: EXPERIENCE.some(([value]) => value === get('iskustvo')) ? get('iskustvo') : '',
    accepts_clients: get('slobodan') === 'da' ? 'true' : '',
    sort: SORT_VALUES[get('red')] ?? 'random',
    seed: SEED,
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
  }
  const lists = useLoad(async () => {
    const [cities, specialties, summary] = await Promise.all([getCities(), getSpecialties(), getTrainersSummary()])
    return { cities: byName(cities), specialties: byName(specialties), summary }
  }, 'filteri')
  const { data, error, reload } = useLoad(() => getTrainers(filters), JSON.stringify(filters))

  if (!lists.data) return <Loading error={lists.error} onRetry={lists.reload} />
  const { cities, specialties, summary } = lists.data

  const change = (changes, options) => setParams((old) => {
    const next = new URLSearchParams(old)
    for (const [name, value] of Object.entries({ strana: '', ...changes })) {
      if (value) next.set(name, value)
      else next.delete(name)
    }
    return next
  }, { preventScrollReset: true, ...options })
  const goTo = (number) => {
    change({ strana: number > 1 ? String(number) : '' })
    list.current?.scrollIntoView()
  }
  const pages = data ? Math.max(Math.ceil(data.total / PAGE_SIZE), 1) : 1
  const filtered = ['ime', 'grad', 'oblast', 'nacin', 'iskustvo', 'slobodan'].some(get)

  return (
    <>
      <title>Treneri | Pronađi se</title>
      <div className="container">
        <div className={styles.hero}>
          <div>
            <p className={styles.path}><Link to="/">Početna</Link> / Treneri</p>
            <h1>Pronađi svog trenera</h1>
            <p>Pogledaj ko u čemu može da ti pomogne, gde radi i koliko iskustva ima, pa izaberi s kim ćeš praviti svoj plan.</p>
            <ul>
              {summary.trainers > 0 && <li>{count(summary.trainers, 'trener', 'trenera', 'trenera')}</li>}
              {summary.cities > 0 && <li>{count(summary.cities, 'grad', 'grada', 'gradova')}</li>}
              <li>Uživo i online</li>
            </ul>
          </div>
          <div className={styles.heroActions}>
            <a href="#svi-treneri" className="button button-coral">Pogledaj trenere</a>
            {!user?.is_trainer && <Link to="/registracija/trener" className="button button-light">Ja sam trener</Link>}
          </div>
        </div>
      </div>

      <section id="svi-treneri" ref={list} className={styles.list}>
        <div className="container">
          <h2>Svi treneri</h2>
          <p className={styles.note}>Savet: pre zahteva se javi treneru na mrežama, da se upoznate. Ovde se nalazite i zajedno pratite treninge.</p>
          {filters.sort === 'random' && <p className={styles.note}>Redosled je nasumičan, da svaki trener dobije istu priliku.</p>}

          <div className={styles.areas} role="group" aria-label="Oblast">
            <button type="button" aria-pressed={!filters.specialty_id} onClick={() => change({ oblast: '' })}>Sve</button>
            {specialties.map((area) => (
              <button key={area.id} type="button" aria-pressed={filters.specialty_id === String(area.id)} onClick={() => change({ oblast: String(area.id) })}>
                {AREA_COLORS[area.name] && <span style={{ background: AREA_COLORS[area.name] }} />}
                {area.name}
              </button>
            ))}
          </div>

          <div className={styles.filters}>
            <SearchField label="Pretraži po imenu ili gradu" placeholder="Pretraži ime ili grad..." value={get('ime')} onChange={(ime) => change({ ime }, { replace: true })} />
            <FilterSelect label="Grad" all="Svi" options={cities.map((city) => [String(city.id), city.name])} value={get('grad')} onChange={(grad) => change({ grad })} />
            <FilterSelect label="Način rada" all="Svi" options={MODES} value={get('nacin')} onChange={(nacin) => change({ nacin })} />
            <FilterSelect label="Iskustvo" all="Svejedno" options={EXPERIENCE} value={get('iskustvo')} onChange={(iskustvo) => change({ iskustvo })} />
            <FilterSelect label="Dostupnost" all="Svejedno" options={FREE} value={get('slobodan')} onChange={(slobodan) => change({ slobodan })} />
            <FilterSelect label="Sortiraj" all="Nasumično" options={SORTS} value={get('red')} onChange={(red) => change({ red })} last />
          </div>

          {error && (
            <div className={styles.empty} role="alert">
              <p>{error}</p>
              <button type="button" className="button button-coral" onClick={reload}>Pokušaj ponovo</button>
            </div>
          )}
          {data && !error && (
            <>
              <p className={styles.found} role="status">
                {filtered && `Pronađeno: ${count(data.total, 'trener', 'trenera', 'trenera')}`}
              </p>
              {data.items.length > 0 ? (
                <div className={styles.cards}>
                  {data.items.map((trainer) => <TrainerCard key={trainer.id} trainer={trainer} />)}
                </div>
              ) : (
                <div className={styles.empty}>
                  <h3>{filtered || page > 1 ? 'Nema trenera za ovaj izbor' : 'Prvi treneri uskoro stižu'}</h3>
                  <p>
                    {filtered || page > 1
                      ? 'Probaj sa manje filtera, ili izaberi trenera koji radi online.'
                      : 'Do tada možeš sam/a da napraviš plan i pratiš napredak.'}
                  </p>
                  {filtered || page > 1
                    ? <button type="button" className="button button-outline" onClick={() => setParams({}, { preventScrollReset: true })}>Prikaži sve trenere</button>
                    : <Link to="/moj-plan" className="button button-outline">Napravi plan</Link>}
                </div>
              )}
              {pages > 1 && data.items.length > 0 && <Pages page={page} pages={pages} onGo={goTo} />}
            </>
          )}
        </div>
      </section>

      {summary.total_kg_lost && (
        <div className={`container ${styles.result}`}>
          <KgLadder kg={summary.total_kg_lost} title="skinuli su zajedno klijenti naših trenera" />
        </div>
      )}

      {!user?.is_trainer && (
        <div className="container">
          <div className={styles.join}>
            <div>
              <h2>Radiš kao trener?</h2>
              <p>Napravi profil, dodaj obrazovanje i mesto gde radiš, i pusti klijente da te pronađu.</p>
            </div>
            <Link to="/registracija/trener" className="button button-coral">Napravi trenerski nalog</Link>
          </div>
        </div>
      )}
    </>
  )
}
