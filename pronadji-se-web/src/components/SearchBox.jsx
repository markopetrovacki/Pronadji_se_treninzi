import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../auth.jsx'
import { searchPage, suggest } from '../search.js'
import Icon from './Icon.jsx'
import styles from './SearchBox.module.css'

const SHORTEST = 2 // od koliko slova kreću predlozi
const WAIT = 200 // ms posle poslednjeg slova

/** Pretraga u headeru. Dok korisnik kuca nudi vežbe i naslove, a Enter otvara stranicu sa svim rezultatima. */
export default function SearchBox({ inputRef }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const id = useId()
  const formRef = useRef(null)
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [found, setFound] = useState(null) // { words, items }, za koji tekst važe predlozi
  const [active, setActive] = useState(-1)
  const words = text.trim().slice(0, 80)

  useEffect(() => setOpen(false), [pathname, search])

  useEffect(() => {
    setActive(-1)
    if (words.length < SHORTEST) {
      setFound(null)
      return
    }
    let current = true
    const timer = setTimeout(async () => {
      // Predlozi su samo pomoć: ako ne uspeju, obična pretraga i dalje radi
      const items = await suggest(words, user).catch(() => [])
      if (current) setFound({ words, items })
    }, WAIT)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [words, user])

  useEffect(() => {
    if (!open) return
    const onPointer = (event) => !formRef.current?.contains(event.target) && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    return () => document.removeEventListener('pointerdown', onPointer)
  }, [open])

  const all = words && { key: 'sve', title: `Prikaži sve rezultate za „${words}“`, to: searchPage(words) }
  const options = found?.items.length ? [...found.items, all] : []
  const shown = open && words.length >= SHORTEST && found !== null

  const go = (option) => {
    setOpen(false)
    setText('')
    navigate(option.to)
  }
  const submit = (event) => {
    event.preventDefault()
    if (shown && options[active]) go(options[active])
    else if (words) {
      setOpen(false)
      navigate(searchPage(words))
    }
  }
  const onKeyDown = (event) => {
    if (event.key === 'Escape' && shown) {
      // Prvi Escape zatvara samo predloge, a ne i meni na telefonu
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    }
    if (!options.length || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    setOpen(true)
    const next = active + (event.key === 'ArrowDown' ? 1 : -1)
    setActive(next < -1 ? options.length - 1 : next >= options.length ? -1 : next)
  }

  return (
    <form ref={formRef} role="search" className={styles.form} onSubmit={submit}>
      <div className={styles.field}>
        <Icon name="lupa" size={18} />
        <input
          ref={inputRef}
          name="search"
          type="search"
          role="combobox"
          aria-label="Pretraga"
          aria-autocomplete="list"
          aria-expanded={shown}
          aria-controls={`${id}-lista`}
          aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
          autoComplete="off"
          maxLength={80}
          placeholder="Pretraži vežbe i članke..."
          value={text}
          onChange={(event) => { setText(event.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onBlur={(event) => event.relatedTarget && !formRef.current.contains(event.relatedTarget) && setOpen(false)}
          onKeyDown={onKeyDown}
        />
      </div>
      {shown && (
        <div className={styles.panel}>
          {options.length > 0 ? (
            <ul id={`${id}-lista`} role="listbox" aria-label="Predlozi">
              {options.map((option, index) => (
                <li
                  key={option.key}
                  id={`${id}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  className={option === all ? styles.all : undefined}
                  // Bez ovoga polje izgubi fokus pre klika
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => go(option)}
                >
                  <span>{option.title}</span>
                  {option.kind && <small>{option.kind}</small>}
                </li>
              ))}
            </ul>
          ) : (
            <p id={`${id}-lista`} role="status">Nema naslova sa „{found.words}“. Pritisni Enter da pretražiš ceo sajt.</p>
          )}
        </div>
      )}
    </form>
  )
}
