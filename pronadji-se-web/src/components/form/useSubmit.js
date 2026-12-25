import { useState } from 'react'

/**
 * Slanje forme: provera polja, greške i zaključavanje dugmeta dok traje slanje.
 * validate(data) vraća greške po nazivu polja, na primer { email: 'Upiši email.' }
 * send(data) šalje podatke; ako baci grešku, njen tekst se prikaže iznad dugmeta.
 */
export function useSubmit(validate, send) {
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const onSubmit = async (event) => {
    event.preventDefault()
    if (sending) return
    const form = event.currentTarget
    const data = new FormData(form)
    const found = validate(data)
    setErrors(found)
    setError('')
    const firstInvalid = Array.from(form.elements).find((element) => found[element.name])
    if (firstInvalid) {
      firstInvalid.focus()
      return
    }
    setSending(true)
    try {
      await send(data)
    } catch (problem) {
      setErrors(problem.fields ?? {})
      setError(problem.message)
    } finally {
      setSending(false)
    }
  }

  // Greška nestaje čim korisnik počne da ispravlja to polje
  const onChange = ({ target }) => {
    if (errors[target.name]) setErrors({ ...errors, [target.name]: undefined })
  }

  // noValidate: greške prikazujemo mi, na srpskom, umesto browsera
  return { formProps: { onSubmit, onChange, noValidate: true }, errors, error, sending }
}
