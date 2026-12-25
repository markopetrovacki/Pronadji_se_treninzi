import { useEffect, useState } from 'react'
import styles from './Auth.module.css'

const WAIT = 60 // sekundi između dva slanja

/** Link „Pošalji ponovo“. Posle slanja se zaključa na minut, da se emailovi ne gomilaju. */
export default function Resend({ send }) {
  const [left, setLeft] = useState(0)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!left) return
    const timer = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(timer)
  }, [left])

  const onClick = async () => {
    setLeft(WAIT)
    setMessage('')
    try {
      await send()
      setMessage('Poslali smo novi link.')
    } catch (problem) {
      setLeft(0)
      setMessage(problem.message)
    }
  }

  return (
    <>
      <button type="button" className={styles.link} disabled={left > 0} onClick={onClick}>
        {left > 0 ? `Pošalji ponovo (${left})` : 'Pošalji ponovo'}
      </button>
      <span role="status" className={styles.small}>{message}</span>
    </>
  )
}
