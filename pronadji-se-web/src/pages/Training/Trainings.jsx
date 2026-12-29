import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import ConfirmButton from '../../components/ConfirmButton.jsx'
import { copyTemplate, deleteTemplate, getPlans, getTemplate, getTemplates, saveTemplate } from '../../planApi.js'
import { TYPE_COLORS, describe, exerciseCount } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import PlanHead from '../Plan/PlanHead.jsx'
import Loading from '../Profile/Loading.jsx'
import Schedule from './Schedule.jsx'
import TrainingEditor from './TrainingEditor.jsx'
import { emptyForm, formFrom } from './editorForm.js'
import styles from './Trainings.module.css'

const PAGE = '/moj-plan/treninzi'

/** Moji treninzi: lista šablona levo, a izabrani desno. Na telefonu su to dve stranice. */
export default function Trainings() {
  const { id } = useParams() // undefined | 'novi' | broj
  const [dirty, setDirty] = useState(false)
  const [search, setSearch] = useState('')
  const { data, error, reload } = useLoad(async () => {
    const [templates, plans] = await Promise.all([getTemplates(), getPlans()])
    return { templates, plans }
  }, 'šabloni')
  if (!data) return <Loading error={error} onRetry={reload} />

  const words = search.trim().toLowerCase()
  const shown = data.templates.filter((item) => item.name.toLowerCase().includes(words))
  const leave = (event) => {
    if (dirty && !window.confirm('Izmene nisu sačuvane. Napustiti trening?')) event.preventDefault()
  }

  return (
    <>
      <title>Moji treninzi | Pronađi se</title>
      <PlanHead
        title="Moji treninzi"
        text={id ? undefined : 'Napravi trening jednom, pa ga zakaži za sve dane koji ti odgovaraju.'}
        back={id ? { to: PAGE, label: 'Moji treninzi' } : { to: '/moj-plan/kalendar', label: 'Moj plan' }}
      />
      <div className={`${styles.content} ${id ? styles.opened : ''}`}>
        <div className={`container ${styles.columns}`}>
          <div className={styles.list}>
            <input type="search" aria-label="Pretraži treninge" placeholder="Pretraži treninge..." value={search} onChange={(event) => setSearch(event.target.value)} />
            <ul>
              {shown.map((item) => (
                <li key={item.id}>
                  <Link to={`${PAGE}/${item.id}`} onClick={leave} aria-current={String(item.id) === id ? 'page' : undefined} style={{ '--type': TYPE_COLORS[item.type] }}>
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
            <Link to={`${PAGE}/novi`} onClick={leave} className="button button-purple">+ Novi trening</Link>
          </div>
          <div className={styles.panel}>
            {id
              ? <Template key={id} id={id} plans={data.plans} onDirty={setDirty} onChanged={reload} />
              : (
                <div className={styles.hint}>
                  <h2>Izaberi trening</h2>
                  <p>Otvori trening iz liste da vidiš vežbe i zakažeš ga, ili napravi nov.</p>
                </div>
              )}
          </div>
        </div>
      </div>
    </>
  )
}

function Template({ id, plans, onDirty, onChanged }) {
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
      navigate(`${PAGE}/${saved.id}`, { replace: true, state: { message: 'Trening je sačuvan. Sada ga zakaži.' } })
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
      navigate(`${PAGE}/${made.id}`, { state: { message: 'Ovo je tvoja kopija. Menjaj je slobodno.' } })
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <>
      <div className={styles.head}>
        <h2>{template?.name ?? 'Novi trening'}{template?.is_official && <span>Gotov trening</span>}</h2>
        {template && (
          <div>
            <button type="button" className="button button-outline button-small" disabled={dirty} onClick={copy}>
              {template.is_official ? 'Kopiraj i izmeni' : 'Dupliraj'}
            </button>
            {!template.is_official && (
              <ConfirmButton
                question="Zakazani treninzi ostaju u kalendaru."
                onConfirm={async () => {
                  await deleteTemplate(template.id)
                  onDirty(false)
                  await onChanged()
                  navigate(PAGE)
                }}
              >
                Obriši
              </ConfirmButton>
            )}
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
        onCancel={isNew ? () => navigate(PAGE) : dirty ? () => { changed(false); setVersion(version + 1) } : undefined}
        onDirty={changed}
      />
      {template && <Schedule template={template} plans={plans} dirty={dirty} />}
    </>
  )
}
