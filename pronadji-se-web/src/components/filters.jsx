import { useEffect, useRef, useState } from 'react'
import styles from './filters.module.css'

// Pretraga, izbor i strane, isti na svim stranicama sa listom.

/** Pretraga kreće kad korisnik na trenutak prestane da kuca. */
export function SearchField({ label, placeholder, value, onChange }) {
  const [text, setText] = useState(value)
  const sent = useRef(value)

  // Dugme „nazad“ ili „Prikaži sve“ menja adresu, pa i polje
  useEffect(() => {
    if (value !== sent.current) {
      sent.current = value
      setText(value)
    }
  }, [value])
  useEffect(() => {
    const wanted = text.trim()
    if (wanted === sent.current) return
    const timer = setTimeout(() => {
      sent.current = wanted
      onChange(wanted)
    }, 350)
    return () => clearTimeout(timer)
  }, [text])

  return (
    <input
      type="search"
      className={styles.search}
      aria-label={label}
      placeholder={placeholder}
      maxLength={80}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  )
}

export function FilterSelect({ label, all, options, value, onChange, last }) {
  return (
    <label className={`${styles.select} ${last ? styles.last : ''}`}>
      {label}:
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        {all && <option value="">{all}</option>}
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
    </label>
  )
}

/** Strane liste: Prethodna 1 2 … 9 Sledeća */
export function Pages({ page, pages, onGo }) {
  // Prva, poslednja i strane oko trenutne; ostale su sakrivene iza tri tačke
  const shown = Array.from({ length: pages }, (_, index) => index + 1)
    .filter((number) => number === 1 || number === pages || Math.abs(number - page) <= 1)
  return (
    <nav className={styles.pages} aria-label="Strane">
      <div>
        <button type="button" disabled={page === 1} onClick={() => onGo(page - 1)}>Prethodna</button>
        {shown.map((number, index) => (
          <span key={number}>
            {index > 0 && number - shown[index - 1] > 1 && <i aria-hidden="true">…</i>}
            <button type="button" className={styles.number} aria-label={`Strana ${number}`} aria-current={number === page ? 'page' : undefined} onClick={() => onGo(number)}>{number}</button>
          </span>
        ))}
        <button type="button" disabled={page === pages} onClick={() => onGo(page + 1)}>Sledeća</button>
      </div>
      <p>Strana {page} od {pages}</p>
    </nav>
  )
}
