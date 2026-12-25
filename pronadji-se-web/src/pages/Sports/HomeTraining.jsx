import Block from './Block.jsx'
import styles from './HomeTraining.module.css'
import IndoorHero from './IndoorHero.jsx'
import More from './More.jsx'
import PlanCta from './PlanCta.jsx'
import SportNews from './SportNews.jsx'

const STEPS = [
  {
    title: 'Napravi svoj kutak',
    image: 'kutak',
    text: 'Ne treba ti cela soba – dovoljna su dva kvadrata slobodnog prostora. Prostri prostirku, stavi flašu vode na dohvat ruke i pusti muziku koja te pokreće. Kada kutak uvek čeka spreman, lakše je i početi.',
    more: [
      'Skloni tepih koji klizi i sve o šta možeš da se udariš.',
      'Otvori prozor pre treninga, da vazduh bude svež.',
      'Prostirku ostavi na vidnom mestu, da te podseti.',
    ],
  },
  {
    title: 'Bez opreme, bez izgovora',
    image: 'sklek',
    text: 'Sopstvena težina je sasvim dovoljna za dobar trening. Čučnjevi, sklekovi, plank i iskoraci angažuju celo telo, a svaku vežbu možeš da olakšaš ili otežaš promenom tempa i broja ponavljanja.',
    more: [
      'Lakše: sklekovi na kolenima ili uza zid, čučanj do stolice.',
      'Teže: spuštaj se tri sekunde i zadrži jednu sekundu dole.',
      'Tri kruga po četiri vežbe je sasvim dovoljno za početak.',
    ],
  },
  {
    title: 'Malo, ali redovno',
    image: 'trbusnjaci',
    text: 'Petnaest minuta dnevno donosi više od jednog velikog treninga nedeljno. Telo voli ritam, zato izaberi stalno vreme – posle jutarnje kafe ili pre večere – i drži ga se kao dogovora sa sobom.',
    more: [
      'Upiši treninge u svoj plan, pa označi šta je urađeno.',
      'Ako preskočiš dan, nastavi sutra; ne nadoknađuj dvostruko.',
      'Za dan kada nemaš volje imaj spreman trening od pet minuta.',
    ],
  },
  {
    title: 'Slušaj svoje telo',
    image: 'mobilnost',
    text: 'Svaki trening počni zagrevanjem, a vežbe izvodi polako i pravilno. Ako nešto boli, stani i proveri tehniku. Dani odmora nisu propušteni treninzi – tada se telo oporavlja i jača.',
    more: [
      'Umor i zagrejani mišići su u redu, a oštar bol nije.',
      'Istu grupu mišića ne opterećuj jako dva dana zaredom.',
      'Ako bol ne prolazi nekoliko dana, javi se lekaru.',
    ],
  },
]

export default function HomeTraining() {
  return (
    <>
      <title>Treninzi kod kuće | Pronađi se</title>
      <IndoorHero page="Treninzi kod kuće" badge="Edukacija · Kod kuće 101" text="Dnevna soba, terasa ili hodnik – za dobar trening ti treba samo malo prostora i volje.">
        <span>Ostani u <mark>formi</mark></span> i kada ti se ne ide nigde
      </IndoorHero>
      <Block id="osnove" title="Kod kuće 101" text="Četiri koraka do treninga koji ti odgovara – u tvom prostoru i tvojim tempom.">
        <ol className={styles.steps}>
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <img src={`/slike/objave/${step.image}.png`} alt="" loading="lazy" />
              <span className={styles.number} aria-hidden="true"><i>{`0${index + 1}`}</i></span>
              <div>
                <p className={styles.label}>{`Korak 0${index + 1}`}</p>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
                <More about={step.title} items={step.more} />
              </div>
            </li>
          ))}
        </ol>
      </Block>
      <section className={styles.banner}>
        <div className="container">
          <span>Zapamti</span>
          <p>Nije svaki trening podjednako efikasan, ali je svaki bitan.</p>
          <small>Svaki vid aktivnosti se računa.</small>
        </div>
      </section>
      <SportNews sport="kod-kuce" />
      <PlanCta sport="kod-kuce" />
    </>
  )
}
