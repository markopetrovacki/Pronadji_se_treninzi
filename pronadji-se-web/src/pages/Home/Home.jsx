import Faq from './Faq.jsx'
import Guides from './Guides.jsx'
import Hero from './Hero.jsx'
import PlanIntro from './PlanIntro.jsx'
import Running from './Running.jsx'
import StreetWorkout from './StreetWorkout.jsx'

export default function Home() {
  return (
    <>
      <title>Pronađi se kroz pokret | Pronađi se</title>
      <Hero />
      <PlanIntro />
      <Guides />
      <StreetWorkout />
      <Running />
      <Faq />
    </>
  )
}
