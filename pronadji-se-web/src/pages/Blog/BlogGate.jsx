import { Link } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { BLOG_READY } from '../../navigation.js'
import Loading from '../Profile/Loading.jsx'
import styles from './BlogGate.module.css'

/** Dok blog nije spreman (BLOG_READY), posetioci vide „Uskoro“, a administratori i autori pravi blog. */
export default function BlogGate({ children }) {
  const { user } = useAuth()
  if (BLOG_READY) return children
  if (user === undefined) return <Loading />
  if (!user?.can_write_posts) return <Soon />
  return (
    <>
      <p className={styles.notice}>Blog za sada vide samo administratori i autori. Svi ostali vide „Uskoro“.</p>
      {children}
    </>
  )
}

function Soon() {
  return (
    <section className={styles.page}>
      <title>Blog uskoro stiže | Pronađi se</title>
      <div className={styles.card}>
        <span>Uskoro</span>
        <h1>Blog je u pripremi</h1>
        <p>Pišemo prve tekstove o treningu u teretani, kod kuće, u parku i na stazi. Do tada pogledaj osnove za svoj sport ili napravi svoj plan.</p>
        <div>
          <Link to="/moj-plan" className="button button-coral">Napravi svoj plan</Link>
          <Link to="/sportovi/teretana" className="button button-outline">Osnove treninga</Link>
        </div>
      </div>
    </section>
  )
}
