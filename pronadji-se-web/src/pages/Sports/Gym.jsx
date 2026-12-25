import Block from './Block.jsx'
import styles from './Gym.module.css'
import IndoorHero from './IndoorHero.jsx'
import More from './More.jsx'
import PlanCta from './PlanCta.jsx'
import SportNews from './SportNews.jsx'

const STORIES = [
  {
    title: 'Prvi dan u teretani',
    image: 'teretana',
    text: 'Ponesi peškir, flašu vode i udobnu obuću. Prvih nekoliko dolazaka iskoristi da upoznaš prostor i sprave. Potpuno je u redu da ne znaš sve – svi su nekada bili početnici.',
    more: [
      'Dođi van gužve, na primer pre podne ili kasnije uveče.',
      'Zamoli trenera u sali da ti pokaže sprave koje planiraš da koristiš.',
      'Prvi trening neka traje 30 do 40 minuta, sa lakim opterećenjem.',
    ],
  },
  {
    title: 'Bonton u teretani',
    image: 'objave/bonton',
    text: 'Vrati tegove na mesto i obriši spravu posle korišćenja. Ne zauzimaj spravu dok gledaš telefon između serija. Ako nisi siguran, samo pitaj: „Da li radiš ovde?“',
    more: [
      'Ako neko čeka, ponudi da se smenjujete između serija.',
      'Ne prolazi blizu nekoga ko upravo diže teret.',
      'Savete o tehnici daj samo kada te neko pita.',
    ],
  },
  {
    title: 'Pronađi šta ti odgovara',
    image: 'objave/ledja',
    text: 'Snaga, mršavljenje, kondicija ili mobilnost – svaki cilj traži drugačiji pristup. Izaberi jedan glavni cilj i njemu prilagodi trening, a ne obrnuto.',
    more: [
      'Snaga: manje ponavljanja, veće opterećenje i duža pauza.',
      'Kondicija: duži rad umerenim tempom, dva do tri puta nedeljno.',
      'Drži se istog plana bar osam nedelja pre nego što ga promeniš.',
    ],
  },
  {
    title: 'Tehnika pre kilaže',
    image: 'objave/mrtvo-dizanje',
    text: 'Svaki trening počni zagrevanjem od 5 do 10 minuta. Pravilno izvođenje i kontrolisano disanje važniji su od težine. Između serija odmori 60 do 120 sekundi.',
    more: [
      'Prvu seriju svake vežbe uradi sa praznom šipkom ili lakim tegovima.',
      'Izdahni kada savladavaš otpor, a udahni dok vraćaš teret.',
      'Težinu povećaj tek kada sve serije uradiš čistom tehnikom.',
    ],
  },
]

export default function Gym() {
  return (
    <>
      <title>Treninzi u teretani | Pronađi se</title>
      <IndoorHero page="Treninzi u teretani" badge="Edukacija · Teretana 101" text="Kratak vodič za sve koji ulaze u svet treninga – bez stresa, bez predrasuda.">
        <mark>Ego</mark> ostavi na ulaznim vratima teretane
      </IndoorHero>
      <Block id="osnove" title="Teretana 101" text="Četiri kratke priče za lakši početak. Pročitaj ih za pet minuta.">
        <ol className={styles.stories}>
          {STORIES.map((story, index) => (
            <li key={story.title}>
              <img src={`/slike/${story.image}.png`} alt="" loading="lazy" />
              <div>
                <p className={styles.number}><span>{`0${index + 1}`}</span>Teretana 101</p>
                <h3>{story.title}</h3>
                <p>{story.text}</p>
                <More about={story.title} items={story.more} outlined />
              </div>
            </li>
          ))}
        </ol>
      </Block>
      <SportNews sport="teretana" />
      <PlanCta sport="teretana" />
    </>
  )
}
