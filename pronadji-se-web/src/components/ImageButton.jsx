import { useRef, useState } from 'react'
import { IMAGE_TYPES, shrinkImage } from '../images.js'

/** Dugme koje otvara izbor slike i odmah je šalje. onImage(blob) čuva sliku, onError(tekst) prikazuje grešku. */
export default function ImageButton({ onImage, onError, className, children }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const pick = async ({ target }) => {
    const [file] = target.files
    target.value = '' // da ista slika može da se izabere ponovo
    if (!file) return
    setBusy(true)
    onError('')
    try {
      await onImage(await shrinkImage(file))
    } catch (problem) {
      onError(problem.message)
    }
    setBusy(false)
  }
  return (
    <>
      <input ref={input} type="file" accept={IMAGE_TYPES} hidden onChange={pick} />
      <button type="button" className={className} disabled={busy} onClick={() => input.current.click()}>
        {busy ? 'Šaljem...' : children}
      </button>
    </>
  )
}
