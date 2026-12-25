import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth.jsx'
import Icon from '../../components/Icon.jsx'
import Block from './Block.jsx'
import More from './More.jsx'
import PageHead from './PageHead.jsx'
import PlanCta from './PlanCta.jsx'
import styles from './Running.module.css'
import RunningPlanModal from './RunningPlanModal.jsx'
import SportNews from './SportNews.jsx'

const REASONS = [
  { icon: 'srce', title: 'Zdravije srce i bolja kondicija', text: 'Redovno trčanje jača srce i pluća, pa ti svakodnevni napori postaju lakši.' },
  { icon: 'energija', title: 'Više energije tokom dana', text: 'Posle nekoliko nedelja primetićeš da se brže razbudiš i ređe osećaš umor.' },
  { icon: 'osmeh', title: 'Manje stresa i bolje raspoloženje', text: 'Trčanje smanjuje napetost i pomaže da glavu očistiš od briga.' },
  { icon: 'san', title: 'Bolji san', text: 'Telo koje se kreće tokom dana uveče brže tone u dubok i miran san.' },
  { icon: 'stit', title: 'Jače kosti i zglobovi', text: 'Uz postepen napredak, trčanje jača kosti, tetive i mišiće oko zglobova.' },
  { icon: 'svet', title: 'Bilo gde i bilo kada', text: 'Park, kej ili ulica pored kuće – staza je svuda gde postoji put.' },
]
const DISTANCES = [
  { name: '5 km', title: 'Prvi cilj za početnike', text: 'Dostižan za 8 nedelja uz plan „od kauča do 5 km“.', icon: 'staza-kvacica' },
  { name: '10 km', title: 'Kada trčanje postane navika', text: 'Tri treninga nedeljno i nekoliko meseci strpljenja.' },
  { name: '21,1 km', title: 'Polumaraton', text: 'Ozbiljan izazov koji traži plan od 10 do 12 nedelja.' },
  { name: '42,195 km', title: 'Maraton', text: 'Kruna trkačke priče – za one koji trče već duže vreme.', icon: 'zastavica-bela' },
]
const FACTS = [
  {
    title: 'Trčanje je staro koliko i čovek',
    text: 'Naučnici smatraju da su rani ljudi trčanjem na duge staze satima pratili plen dok se ne bi umorio.',
    more: ['Znojenje nam pomaže da se hladimo dok trčimo, što većina životinja ne može.', 'Dugačke tetive u nogama rade kao opruge i štede energiju pri svakom koraku.'],
  },
  {
    title: 'Stopalo nosi višestruku težinu',
    text: 'Pri svakom koraku na stopalo deluje sila dva do tri puta veća od telesne težine – zato su dobre patike važne.',
    more: ['Kraći i češći koraci smanjuju udarac pri dodiru sa podlogom.', 'Podlogu menjaj: staza u parku je mekša od asfalta.'],
  },
  {
    title: 'Trkačka euforija postoji',
    text: 'Posle dužeg trčanja mnogi osećaju prijatnu opuštenost i dobro raspoloženje, poznato kao „trkačka euforija“.',
    more: ['Najčešće se javlja posle dužeg trčanja umerenim tempom.', 'Ne oseti je svako, i to je sasvim u redu.'],
  },
]
// Isti raspored pravi i backend (app/services/running_plan.py)
const WEEKS = [
  '1 min trčanje / 2 min hodanje × 8',
  '2 min trčanje / 2 min hodanje × 6',
  '3 min trčanje / 2 min hodanje × 5',
  '5 min trčanje / 2 min hodanje × 4',
  '8 min trčanje / 2 min hodanje × 3',
  '10 min trčanje / 2 min hodanje × 2',
  '20 min trčanja bez pauze',
  '5 km laganim tempom – cilj!',
]
const TIPS = [
  { icon: 'patike', title: 'Dobre patike', text: 'Izaberi patike za trčanje koje odgovaraju tvom stopalu, ne samo izgledu.' },
  { icon: 'zagrevanje', title: 'Zagrevanje pre trčanja', text: 'Pet minuta brzog hoda i razgibavanja priprema mišiće i zglobove.' },
  { icon: 'tempo', title: 'Tempo u kom možeš da pričaš', text: 'Ako možeš da izgovoriš celu rečenicu, tempo je dobar za početak.' },
  { icon: 'odmor', title: 'Odmor je deo treninga', text: 'Između treninga ostavi bar jedan dan odmora da se telo oporavi.' },
]

export default function Running() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <title>Trčanje | Pronađi se</title>
      <PageHead track title="Trčanje" text="Najjednostavniji sport na svetu – treba ti samo par patika i prvi korak." />

      <Block title="Zašto trčati" text="Šest razloga da obuješ patike već ove nedelje.">
        <ul className={styles.reasons}>
          {REASONS.map((reason) => (
            <li key={reason.title}>
              <span><Icon name={`korist-${reason.icon}`} /></span>
              <h3>{reason.title}</h3>
              <p>{reason.text}</p>
            </li>
          ))}
        </ul>
      </Block>

      <Block theme="mint" title="Od prvog koraka do maratona" text="Svaka distanca je nova stanica na tvojoj stazi.">
        <ol className={styles.road}>
          {DISTANCES.map((distance) => (
            <li key={distance.name}>
              <span className={styles.stop}>{distance.icon && <Icon name={distance.icon} />}</span>
              <div>
                <strong>{distance.name}</strong>
                <h3>{distance.title}</h3>
                <p>{distance.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Block>

      <Block title="Da li si znao?" text="Zanimljivosti iz sveta trčanja.">
        <div className={styles.facts}>
          <article className={styles.marathon}>
            <span>Zanimljivost</span>
            <strong aria-hidden="true">42,195</strong>
            <h3>Zašto maraton ima baš 42,195 km?</h3>
            <p>Po legendi, glasnik Fidipid je trčao od Maratona do Atine da javi vest o pobedi. Tačna dužina od 42,195 km određena je na Olimpijskim igrama u Londonu 1908. godine, a kao zvanična je usvojena 1921. godine.</p>
          </article>
          <div>
            {FACTS.map((fact) => (
              <article key={fact.title}>
                <h3>{fact.title}</h3>
                <p>{fact.text}</p>
                <More about={fact.title} items={fact.more} />
              </article>
            ))}
          </div>
        </div>
      </Block>

      <Block id="plan" theme="mint" title="Od kauča do 5 km za 8 nedelja" text="Prvi koraci – tri treninga nedeljno, po 20 do 30 minuta.">
        <ol className={styles.weeks}>
          {WEEKS.map((week, index) => (
            <li key={week} style={{ background: `color-mix(in srgb, var(--green) ${6 + index * 7}%, #fff)` }}>
              <p>Nedelja {index + 1}{index === 7 && <Icon name="zastavica" />}</p>
              <strong>{week}</strong>
            </li>
          ))}
        </ol>
        <ul className={styles.tips}>
          {TIPS.map((tip) => (
            <li key={tip.title}>
              <span><Icon name={`savet-${tip.icon}`} /></span>
              <div><h3>{tip.title}</h3><p>{tip.text}</p></div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={`button button-coral ${styles.add}`}
          onClick={() => (user ? setAdding(true) : navigate('/prijava?dalje=/sportovi/trcanje'))}
        >
          <Icon name="plus-beli" />Dodaj plan u Moj plan
        </button>
      </Block>

      <SportNews sport="trcanje" />
      <PlanCta sport="trcanje" />
      {adding && <RunningPlanModal onClose={() => setAdding(false)} />}
    </>
  )
}
