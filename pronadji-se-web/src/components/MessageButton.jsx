import { useState } from 'react'
import { useNavigate } from 'react-router'
import { openConversation } from '../messagesApi.js'

/** Otvara razgovor sa osobom iz ove saradnje. base: '/poruke' za klijenta, '/trener/poruke' za trenera */
export default function MessageButton({ collaborationId, base, className = 'button button-outline', children = 'Pošalji poruku' }) {
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const open = async () => {
    setBusy(true)
    setError('')
    try {
      const conversation = await openConversation(collaborationId)
      navigate(`${base}/${conversation.id}`)
    } catch (problem) {
      setError(problem.message)
      setBusy(false)
    }
  }
  return (
    <button type="button" className={className} disabled={busy} onClick={open}>
      {error || children}
    </button>
  )
}
