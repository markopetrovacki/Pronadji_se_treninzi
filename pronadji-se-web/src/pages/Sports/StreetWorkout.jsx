import { useState } from 'react'
import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import { getParks } from '../../parksApi.js'
import { useLoad } from '../../useLoad.js'
import ParkMap from '../Parks/ParkMap.jsx'
import { PARKS_PAGE, placeOf } from '../Parks/parks.js'
import Block from './Block.jsx'
import Chips from './Chips.jsx'
import PageHead from './PageHead.jsx'
import SportNews from './SportNews.jsx'
import styles from './StreetWorkout.module.css'

const FACTS = [
  { icon: 'novcanik', title: '0 din', text: 'Bez članarine' },
  { icon: 'telo', title: '100%', text: 'Sopstvena težina kao opterećenje' },
  { icon: 'sunce', title: 'Na otvorenom', text: 'Svež vazduh i druženje' },
  { icon: 'rast', title: 'Svi nivoi', text: 'Od prvog zgiba do naprednih veština' },
]
const LEVELS = ['Početni', 'Srednji', 'Napredni']
const EXERCISES = [
  { icon: 'zgib', level: 'Srednji', muscles: 'leđa, biceps', name: 'Zgib', sets: '3 × 5–8' },
  { icon: 'australijski-zgib', level: 'Početni', muscles: 'leđa', name: 'Australijski zgib (niska prečka)', sets: '3 × 8–12' },
  { icon: 'propadanje', level: 'Srednji', muscles: 'grudi, triceps', name: 'Propadanje na razboju', sets: '3 × 6–10' },
  { icon: 'sklek', level: 'Početni', muscles: 'grudi, ramena', name: 'Sklek', sets: '3 × 10–15' },
  { icon: 'cucanj', level: 'Početni', muscles: 'noge', name: 'Čučanj', sets: '3 × 15–20' },
  { icon: 'l-sit', level: 'Napredni', muscles: 'stomak', name: 'L-sit na razboju', sets: '4 × 10–15 s' },
]
// left, top: gde je tačka na slici, u procentima
const GOOD_PARK = [
  { icon: 'vratilo', title: 'Vratila na više visina', text: 'Za zgibove, vis i veštine.', left: 17.1, top: 29.5 },
  { icon: 'razboj', title: 'Razboj (paralele)', text: 'Za propadanja i L-sit.', left: 34.2, top: 61.4 },
  { icon: 'niska-precka', title: 'Niske prečke', text: 'Za australijske zgibove i početnike.', left: 49.6, top: 77.3 },
  { icon: 'lestve', title: 'Švedske lestve', text: 'Za istezanje i vežbe stomaka.', left: 66.7, top: 31.8 },
  { icon: 'podloga', title: 'Meka gumena podloga', text: 'Sigurnost pri padu.', left: 80.3, top: 79.5 },
  { icon: 'rasveta', title: 'Rasveta', text: 'Za trening uveče.', left: 90.6, top: 25 },
  { icon: 'cesma', title: 'Česma sa pijaćom vodom', text: 'Voda je uvek na dohvat ruke.', left: 12, top: 79.5 },
  { icon: 'tabla', title: 'Tabla sa osnovnim vežbama', text: 'Pomoć za početnike.', left: 56.4, top: 36.4 },
]

export default function StreetWorkout() {
  const [level, setLevel] = useState('')
  return (
    <>
      <title>Street workout | Pronađi se</title>
      <PageHead title="Street Workout" text="Trening sa sopstvenom težinom, na otvorenom, dostupan svima." />

      <Block title="Osnove street workouta" text="Sve što ti treba je prečka, malo prostora i volja.">
        <div className={styles.basics}>
          <div>
            <p>Street workout je trening sa sopstvenom težinom na otvorenom – na vratilima, razbojima i spravama u parkovima. Nastao je na ulicama velikih gradova, a danas ga vežbaju ljudi svih uzrasta, od rekreativaca do takmičara.</p>
            <p>Za početnike je odličan jer ne zahteva članarinu ni opremu, a svaka vežba ima lakšu varijantu. Napredni vežbači u njemu pronalaze izazov kroz veštine poput muscle-upa, prednje vage i stoja na rukama.</p>
          </div>
          <ul>
            {FACTS.map((fact) => (
              <li key={fact.title}>
                <span><Icon name={fact.icon} /></span>
                <strong>{fact.title}</strong>
                <p>{fact.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </Block>

      <Block theme="mint" title="Osnovne vežbe" text="Šest vežbi za početak. Izaberi nivo i kreni od onoga što ti odgovara.">
        <Chips label="Nivo" options={LEVELS} value={level} onChange={setLevel} />
        <ol className={styles.exercises}>
          {EXERCISES.map((exercise, index) => (!level || exercise.level === level) && (
            <li key={exercise.name}>
              <div className={styles.drawing}><span>{index + 1}</span><Icon name={`vezba-${exercise.icon}`} /></div>
              <div className={styles.info}>
                <p><span data-level={exercise.level}>{exercise.level}</span>{exercise.muscles}</p>
                <h3>{exercise.name}</h3>
                <p>Preporuka: {exercise.sets}</p>
              </div>
            </li>
          ))}
        </ol>
      </Block>

      <SportNews sport="street-workout" />
      <TopParks />

      <Block title="Kako izgleda dobar park" text="Osam stvari po kojima prepoznaješ park u kom se dobro trenira.">
        <div className={styles.photo}>
          <img src="/slike/parkovi/usce.webp" alt="Park sa spravama za vežbanje" loading="lazy" />
          {GOOD_PARK.map((item, index) => (
            <span key={item.title} aria-hidden="true" style={{ left: `${item.left}%`, top: `${item.top}%` }}>{index + 1}</span>
          ))}
        </div>
        <ol className={styles.goodPark}>
          {GOOD_PARK.map((item, index) => (
            <li key={item.title}>
              <p className={styles.icons}><span>{index + 1}</span><span><Icon name={`park-${item.icon}`} /></span></p>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ol>
        <div className={styles.suggest}>
          <p>Imaš predlog za novi park? Javi nam.</p>
          <Link to={`${PARKS_PAGE}#predlozi`} className="button button-coral">Predloži park <Icon name="strelica-desno-bela" /></Link>
        </div>
      </Block>
    </>
  )
}

/** Mapa i pet najbolje ocenjenih parkova. Sakriveno dok nema nijednog parka. */
function TopParks() {
  const { data } = useLoad(getParks, 'parkovi')
  if (!data?.length) return null
  return (
    <Block theme="mint" title="Parkovi u Srbiji" text="Najbolje ocenjeni parkovi za trening na otvorenom.">
      <div className={styles.parks}>
        <div className={styles.map}><ParkMap parks={data} linked /></div>
        <div>
          <ol className={styles.parkList}>
            {data.slice(0, 5).map((park) => (
              <li key={park.id}>
                <span className={styles.rank}>{park.rank}</span>
                <div>
                  <h3><Link to={`${PARKS_PAGE}?park=${park.id}`}>{park.name}</Link></h3>
                  <p><span>{park.city}</span>{placeOf(park) && <><Icon name="mesto" />{placeOf(park)}</>}</p>
                </div>
                {park.images[0] && <img src={park.images[0]} alt="" loading="lazy" />}
              </li>
            ))}
          </ol>
          <Link to={PARKS_PAGE} className={styles.all}>Pogledaj sve parkove na mapi i u tabeli <Icon name="strelica-koralna" /></Link>
        </div>
      </div>
    </Block>
  )
}
