import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import Icon from '../../components/Icon.jsx'
import { copyTemplate, deleteTemplate, getTemplate, saveTemplate } from '../../planApi.js'
import { TYPE_COLORS, describe, exerciseCount } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import Loading from '../Profile/Loading.jsx'
import TrainingEditor from './TrainingEditor.jsx'
import { emptyForm, formFrom } from './editorForm.js'
import { trainingsPage } from './trainingsPage.js'
import styles from './Trainings.module.css'

// Klik u listi menja samo ovaj deo, pa stranica ne skače (vidi ScrollManager u App.jsx)
const STAY = { keepScroll: true }

/**
 * Moji treninzi: lista šablona levo, a izabrani desno. Na telefonu se vidi jedno po jedno.
 * page: na kojoj su stranici (vidi trainingsPage.js); after(template, dirty): šta stoji ispod treninga
 */
export default function Trainings({ templates, page, after, onChanged }) {
  const [params] = useSearchParams()
  const id = params.get('sablon') // null | 'novi' | broj
  const [dirty, setDirty] = useState(false)
  const [search, setSearch] = useState('')
  const top = useRef(null)
  const opened = useRef(id)

  // Kad se otvori drugi trening, početak ovog dela mora da se vidi
  useEffect(() => {
    if (opened.current === id) return
    opened.current = id
    const section = top.current.closest('section') ?? top.current
    if (section.getBoundingClientRect().top < 0) section.scrollIntoView()
  }, [id])

  const words = search.trim().toLowerCase()
  const shown = templates.filter((item) => item.name.toLowerCase().includes(words))
  const pageOf = (item) => trainingsPage(item, params, page)
  const leave = (event) => {
    if (dirty && !window.confirm('Izmene nisu sačuvane. Napustiti trening?')) event.preventDefault()
  }

  return (
    <div ref={top} className={`container ${styles.columns} ${id ? styles.opened : ''}`}>
      <div className={styles.list}>
        <input type="search" aria-label="Pretraži treninge" placeholder="Pretraži treninge..." value={search} onChange={(event) => setSearch(event.target.value)} />
        <ul>
          {shown.map((item) => (
            <li key={item.id}>
              <Link to={pageOf(item.id)} state={STAY} onClick={leave} aria-current={String(item.id) === id ? 'true' : undefined} style={{ '--type': TYPE_COLORS[item.type] }}>
                <span className={styles.letter} aria-hidden="true">{item.name[0].toUpperCase()}</span>
                <span className={styles.name}>
                  <strong>{item.name}</strong>
                  <small>{[...describe(item), exerciseCount(item.exercise_count)].join(' · ')}</small>
                </span>
                {item.is_official && <span className={styles.badge}>Gotov</span>}
              </Link>
            </li>
          ))}
        </ul>
        {!shown.length && <p>Nema treninga sa tim nazivom.</p>}
        <Link to={pageOf('novi')} state={STAY} onClick={leave} className="button button-purple">+ Novi trening</Link>
      </div>
      <div className={styles.panel}>
        {id ? (
          <>
            <Link to={pageOf(null)} state={STAY} onClick={leave} className={styles.back}><Icon name="levo" />Svi treninzi</Link>
            <Template key={id} id={id} after={after} pageOf={pageOf} onDirty={setDirty} onChanged={onChanged} />
          </>
        ) : (
          <div className={styles.hint}>
            <h3>Izaberi trening</h3>
            <p>Otvori trening iz liste da vidiš vežbe i zakažeš ga, ili napravi nov.</p>
          </div>
        )}
      </div>
    </div>
  )
}

function Template({ id, after, pageOf, onDirty, onChanged }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [version, setVersion] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [message, setMessage] = useState(location.state?.message ?? '')
  const [error, setError] = useState('')
  const isNew = id === 'novi'
  const { data, error: loadError, reload, setData } = useLoad(async () => {
    if (isNew) return { template: null, form: emptyForm() }
    const template = await getTemplate(id)
    return { template, form: formFrom(template) }
  }, id)

  const changed = useCallback((value) => {
    setDirty(value)
    onDirty(value)
    if (value) setMessage('')
  }, [onDirty])

  if (!data) return <Loading error={loadError} onRetry={reload} />
  const { template, form } = data

  const save = async (content) => {
    const saved = await saveTemplate(content, template?.id)
    changed(false)
    await onChanged()
    if (isNew) {
      navigate(pageOf(saved.id), { replace: true, state: { ...STAY, message: 'Trening je sačuvan. Sada ga zakaži.' } })
    } else {
      setData({ template: saved, form: formFrom(saved) })
      setVersion(version + 1)
      setMessage('Trening je sačuvan.')
    }
  }
  const copy = async () => {
    setError('')
    try {
      const made = await copyTemplate(template.id)
      await onChanged()
      navigate(pageOf(made.id), { state: { ...STAY, message: 'Ovo je tvoja kopija. Menjaj je slobodno.' } })
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <>
      <div className={styles.head}>
        <h3>{template?.name ?? 'Novi trening'}{template?.is_official && <span>Gotov trening</span>}</h3>
        {template && (
          <div>
            <button type="button" className="button button-outline button-small" disabled={dirty} onClick={copy}>
              {template.is_official ? 'Kopiraj i izmeni' : 'Dupliraj'}
            </button>
            <ConfirmButton
              question={template.is_official ? 'Primer se briše samo iz tvoje liste i ne može da se vrati.' : 'Zakazani treninzi ostaju u kalendaru.'}
              onConfirm={async () => {
                await deleteTemplate(template.id)
                onDirty(false)
                navigate(pageOf(null), { replace: true, state: STAY })
                await onChanged()
              }}
            >
              Obriši
            </ConfirmButton>
          </div>
        )}
      </div>
      {template?.is_official && <p className={styles.info}>Ovo je gotov trening sajta. Možeš odmah da ga zakažeš, a ako želiš drugačije vežbe, prvo ga kopiraj.</p>}
      {message && <p className={styles.message} role="status">{message}</p>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      <TrainingEditor
        key={version}
        initial={form}
        readOnly={template?.is_official}
        withNote
        saveLabel="Sačuvaj trening"
        onSave={save}
        onCancel={isNew ? () => { onDirty(false); navigate(pageOf(null), { replace: true, state: STAY }) } : dirty ? () => { changed(false); setVersion(version + 1) } : undefined}
        onDirty={changed}
      />
      {template && after(template, dirty)}
    </>
  )
}
