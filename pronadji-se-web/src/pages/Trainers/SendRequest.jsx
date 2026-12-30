import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth.jsx'
import { DAYS_OPTIONS, EXPERIENCE_OPTIONS, GOAL_OPTIONS } from '../../body.js'
import Avatar from '../../components/Avatar.jsx'
import { Choices, FormError, SelectField, SubmitButton, TextArea, TextField } from '../../components/form/fields.jsx'
import { useSubmit } from '../../components/form/useSubmit.js'
import { collect, required } from '../../components/form/validate.js'
import Icon from '../../components/Icon.jsx'
import Modal from '../../components/Modal.jsx'
import { getProfile, hasBodyConsent } from '../../profileApi.js'
import { AVAILABILITY, BODY_SCOPES, MODES, experienceText, fullName, modesText } from '../../trainers.js'
import { sendRequest } from '../../trainersApi.js'
import { count } from '../../training.js'
import { useLoad } from '../../useLoad.js'
import BodyConsent, { CONSENT_ERROR } from '../Profile/BodyConsent.jsx'
import Loading from '../Profile/Loading.jsx'
import { saveConsent } from '../Profile/measurementForm.js'
import NoTrainer from './NoTrainer.jsx'
import ShareFields from './ShareFields.jsx'
import { contactsOf } from './Trainer.jsx'
import { loadTrainer } from './loadTrainer.js'
import styles from './SendRequest.module.css'

const MAX_MESSAGE = 500

/** Zašto zahtev trenutno ne može da se pošalje, ili undefined ako može. */
function obstacle(trainer, relation) {
  if (relation === 'self') return 'Ne možeš da pošalješ zahtev samom sebi.'
  if (relation === 'mine') return 'Ovo je već tvoj trener.'
  if (relation === 'other') return 'Već imaš trenera. Da izabereš drugog, prvo završi postojeću saradnju.'
  if (relation === 'pending') return 'Zahtev ovom treneru je već poslat i čeka odgovor.'
  if (trainer.availability === 'full') return 'Trener trenutno ne prima nove klijente.'
}

/** Da li ono što je izabrano u formi traži saglasnost za telesne podatke. */
const needsConsent = (form) =>
  form.getAll('share').some((scope) => BODY_SCOPES.includes(scope)) || !!form.get('injuries')?.trim()

export default function SendRequest() {
  const { id } = useParams()
  const { user } = useAuth()
  const { data, error, reload } = useLoad(async () => {
    const [loaded, profile, consent] = await Promise.all([loadTrainer(id, user), getProfile(), hasBodyConsent()])
    return { ...loaded, profile, consent }
  }, id)

  if (!data) return <Loading error={error} onRetry={reload} />
  if (!data.trainer) return <NoTrainer />
  const { trainer, relation } = data
  const name = fullName(trainer)
  const problem = obstacle(trainer, relation)

  return (
    <div className={styles.page}>
      <title>Zahtev za saradnju | Pronađi se</title>
      <div className="container">
        <p className={styles.path}>
          <Link to="/treneri">Treneri</Link> / <Link to={`/treneri/${id}`}>{name}</Link> / Zahtev za saradnju
        </p>
        <h1>Pošalji zahtev</h1>
        <p className={styles.intro}>Napiši šta želiš i izaberi koje podatke deliš. Trener prihvata zahtev, ili ti kratko objasni zašto ne može.</p>
        <div className={styles.columns}>
          {problem ? (
            <div className={styles.card}>
              <p className={styles.problem}>{problem}</p>
              <div className={styles.actions}>
                <Link to="/treneri" className="button button-outline">Pogledaj druge trenere</Link>
                {['mine', 'other', 'pending'].includes(relation) && <Link to="/moji-zahtevi" className="button button-coral">Moji zahtevi</Link>}
              </div>
            </div>
          ) : <RequestForm trainer={trainer} profile={data.profile} consent={data.consent} />}
          <aside>
            <div className={styles.card}>
              <div className={styles.who}>
                <Avatar name={name} url={trainer.avatar_url} className={styles.avatar} />
                <div>
                  <strong>{name}</strong>
                  <p>{[trainer.city, modesText(trainer)].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
              <p className={trainer.availability === 'open' ? styles.open : styles.limited}>
                {[AVAILABILITY[trainer.availability], trainer.availability !== 'full' && trainer.free_places > 0 && count(trainer.free_places, 'slobodno mesto', 'slobodna mesta', 'slobodnih mesta')].filter(Boolean).join(' · ')}
              </p>
              <p>{[experienceText(trainer) && `Iskustvo: ${experienceText(trainer)}`, trainer.has_verified_certificate && 'Proverena diploma'].filter(Boolean).join(' · ')}</p>
            </div>
            <div className={`${styles.card} ${styles.meet}`}>
              <h2>Prvo se upoznajte</h2>
              <p>
                Za prvi razgovor su bolje društvene mreže: tamo vidiš kako trener radi i lakše se dogovorite.
                Pronađi se je mesto gde se nađete i gde zatim zajedno pratite treninge.
              </p>
              {contactsOf(trainer).length > 0 && (
                <ul>
                  {contactsOf(trainer).map((item) => (
                    <li key={item.label}>{item.label}: <a href={item.href} {...(item.external && { target: '_blank', rel: 'noopener noreferrer nofollow' })}>{item.text}</a></li>
                  ))}
                </ul>
              )}
            </div>
            <div className={styles.next}>
              <h2>Šta se dešava dalje</h2>
              <ul>
                <li>Trener dobija tvoj zahtev i čita poruku.</li>
                <li>Odgovor vidiš na stranici Moji zahtevi.</li>
                <li>Ako prihvati, zajedno uređujete tvoj plan.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

function RequestForm({ trainer, profile, consent }) {
  const navigate = useNavigate()
  const [length, setLength] = useState(0)
  const [asksConsent, setAsksConsent] = useState(false)
  const [sent, setSent] = useState(false)
  const modes = [
    trainer.works_in_person && { value: 'in_person', label: [MODES.in_person, trainer.city].filter(Boolean).join(', ') },
    trainer.works_online && { value: 'online', label: MODES.online },
  ].filter(Boolean)

  const { formProps, errors, error, sending } = useSubmit(
    (form) => collect({
      message: required(form.get('message'), 'Napiši kratku poruku.'),
      goal: required(form.get('goal'), 'Izaberi cilj.'),
      experience: required(form.get('experience'), 'Izaberi iskustvo.'),
      days_per_week: required(form.get('days_per_week'), 'Izaberi broj treninga.'),
      mode: required(form.get('mode'), 'Izaberi način rada.'),
      body_consent: !consent && needsConsent(form) && !form.get('body_consent')
        ? CONSENT_ERROR.replace('sačuvamo', 'podelimo') : undefined,
    }),
    async (form) => {
      await saveConsent(form)
      await sendRequest({
        trainer_id: trainer.id,
        message: form.get('message').trim(),
        goal: form.get('goal'),
        experience: form.get('experience'),
        days_per_week: Number(form.get('days_per_week')),
        mode: form.get('mode'),
        available_times: form.get('available_times').trim() || null,
        injuries: form.get('injuries').trim() || null,
        share: form.getAll('share'),
      })
      setSent(true)
    },
  )
  const onChange = (event) => {
    formProps.onChange(event)
    setAsksConsent(!consent && needsConsent(new FormData(event.currentTarget)))
  }
  const back = `/treneri/${trainer.id}`

  return (
    <form {...formProps} onChange={onChange} className={styles.form}>
      <section className={styles.card}>
        <h2>Tvoja poruka</h2>
        <TextArea
          label="Šta želiš da postigneš i kakva pomoć ti treba?"
          name="message"
          maxLength={MAX_MESSAGE}
          rows={4}
          placeholder="Zdravo, želim da..."
          help={`${length} od ${MAX_MESSAGE} znakova`}
          onChange={(event) => setLength(event.target.value.length)}
          error={errors.message}
        />
      </section>

      <section className={styles.card}>
        <div>
          <h2>O treningu</h2>
          {profile.goal && <p>Popunili smo iz tvog profila. Promeni ako je za ovaj zahtev drugačije.</p>}
        </div>
        <SelectField label="Cilj" name="goal" placeholder="Izaberi cilj" options={GOAL_OPTIONS} defaultValue={profile.goal ?? ''} error={errors.goal} />
        <Choices label="Iskustvo" name="experience" single options={EXPERIENCE_OPTIONS} selected={profile.experience} error={errors.experience} />
        <Choices label="Koliko puta nedeljno" name="days_per_week" single options={DAYS_OPTIONS} selected={String(profile.days_per_week)} error={errors.days_per_week} />
        <Choices
          label={modes.length === 1 ? `Način rada (trener radi samo ${modesText(trainer)})` : 'Način rada'}
          name="mode"
          single
          options={modes}
          selected={modes.length === 1 ? modes[0].value : undefined}
          error={errors.mode}
        />
        <TextField label="Kada možeš (nije obavezno)" name="available_times" maxLength={200} placeholder="npr. Radnim danima posle 17 h" />
        <TextField label="Povrede ili ograničenja (nije obavezno)" name="injuries" maxLength={1000} placeholder="npr. bol u kolenu" help="Trener ovo vidi odmah, da bi znao da li može da ti pomogne." />
      </section>

      <section className={styles.card}>
        <div>
          <h2>Šta deliš sa trenerom</h2>
          <p>Ti odlučuješ. Izbor možeš da promeniš kad god želiš, na stranici Moji zahtevi.</p>
        </div>
        <ShareFields />
        {asksConsent && <BodyConsent error={errors.body_consent} />}
      </section>

      <FormError>{error}</FormError>
      <div className={styles.actions}>
        <p>Zahtev možeš da povučeš dok trener ne odgovori.</p>
        <Link to={back} className="button button-outline">Odustani</Link>
        <SubmitButton sending={sending} wide={false}>Pošalji zahtev</SubmitButton>
      </div>

      {sent && (
        <Modal title="Zahtev je poslat" small onClose={() => navigate(back)}>
          <div className={styles.sent}>
            <span><Icon name="poslato" /></span>
            <p>Trener je dobio tvoju poruku. Odgovor pratiš na stranici Moji zahtevi, a do tada zahtev možeš da povučeš.</p>
            <div>
              <Link to={back} className="button button-outline">Zatvori</Link>
              <Link to="/moji-zahtevi" className="button button-purple">Prati zahtev</Link>
            </div>
          </div>
        </Modal>
      )}
    </form>
  )
}
