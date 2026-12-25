import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'

/** Padajući meni: zatvara se klikom sa strane, tasterom Escape i prelaskom na drugu stranicu. */
export function useDropdown() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const { pathname } = useLocation()

  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onPointer = (event) => !ref.current?.contains(event.target) && setOpen(false)
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      ref.current?.querySelector('button')?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return { open, setOpen, ref }
}
