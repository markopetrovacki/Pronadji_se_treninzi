import { useId, useState } from 'react'
import { IMAGE_TYPES } from '../../images.js'
import styles from './form.module.css'

// Sva polja primaju „error“ (tekst greške). Ako ga ima, polje postaje crveno.

/** Okvir oko svakog polja: naziv, unos, pomoćni tekst ili greška. */
function Field({ id, label, note, help, error, area, children }) {
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <div className={styles.top}>
        <label htmlFor={id} className={styles.label}>{label}</label>
        {note && <span className={styles.note}>{note}</span>}
      </div>
      <div className={`${styles.box} ${area ? styles.area : ''}`}>{children}</div>
      {error
        ? <p id={`${id}-info`} className={styles.error}>{error}</p>
        : help && <p id={`${id}-info`} className={styles.help}>{help}</p>}
    </div>
  )
}

/** Povezuje polje sa tekstom ispod njega, za čitače ekrana. */
const describe = (id, help, error) => ({
  id,
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error || help ? `${id}-info` : undefined,
})

/** suffix: jedinica na kraju polja (kg, cm, %), note: sitan tekst desno od naziva */
export function TextField({ label, note, suffix, help, error, ...input }) {
  const id = useId()
  return (
    <Field id={id} label={label} note={note} help={help} error={error}>
      <input {...input} {...describe(id, help, error)} />
      {suffix && <span className={styles.suffix} aria-hidden="true">{suffix}</span>}
    </Field>
  )
}

export function PasswordField({ label, help, error, ...input }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  return (
    <Field id={id} label={label} help={help} error={error}>
      <input
        {...input}
        {...describe(id, help, error)}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        spellCheck={false}
      />
      <button
        type="button"
        className={styles.reveal}
        aria-label={`${visible ? 'Sakrij' : 'Prikaži'}: ${label}`}
        onClick={() => setVisible(!visible)}
      >
        {visible ? 'Sakrij' : 'Prikaži'}
      </button>
    </Field>
  )
}

export function TextArea({ label, help, error, ...input }) {
  const id = useId()
  return (
    <Field id={id} label={label} help={help} error={error} area>
      <textarea {...input} {...describe(id, help, error)} />
    </Field>
  )
}

/** Izbor jedne slike u formi. Šalje se tek uz ostatak forme. */
export function ImageField({ label, help, error, ...input }) {
  const id = useId()
  return (
    <Field id={id} label={label} help={help} error={error}>
      <input type="file" accept={IMAGE_TYPES} className={styles.file} {...input} {...describe(id, help, error)} />
    </Field>
  )
}

/** options: [{ value, label }] */
export function SelectField({ label, help, error, placeholder, options, ...input }) {
  const id = useId()
  return (
    <Field id={id} label={label} help={help} error={error}>
      <select defaultValue={input.value === undefined ? '' : undefined} {...input} {...describe(id, help, error)}>
        <option value="" disabled>{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </Field>
  )
}

export function Checkbox({ label, error, ...input }) {
  const id = useId()
  return (
    <div className={error ? styles.invalid : undefined}>
      <label className={styles.checkbox}>
        <input type="checkbox" {...input} {...describe(id, null, error)} />
        <span>{label}</span>
      </label>
      {error && <p id={`${id}-info`} className={`${styles.error} ${styles.checkboxError}`}>{error}</p>}
    </div>
  )
}

/** Decimalan broj: na telefonu otvara tastaturu sa brojevima. Prihvata i zarez i tačku. */
export function NumberField(props) {
  return <TextField inputMode="decimal" autoComplete="off" maxLength={7} {...props} />
}

/**
 * Izbor u obliku dugmića. options: [{ value, label }]
 * single: može samo jedna opcija; selected: šta je unapred izabrano (kad nije single, lista)
 */
export function Choices({ label, name, options, single, selected, help, error }) {
  const id = useId()
  return (
    <fieldset className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <legend className={styles.label} style={{ marginBottom: 8 }}>{label}</legend>
      <div className={styles.choices}>
        {options.map((option) => (
          <label key={option.value} className={styles.choice}>
            <input
              type={single ? 'radio' : 'checkbox'}
              name={name}
              value={option.value}
              defaultChecked={[selected].flat().includes(option.value)}
              aria-describedby={error || help ? `${id}-info` : undefined}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error
        ? <p id={`${id}-info`} className={styles.error}>{error}</p>
        : help && <p id={`${id}-info`} className={styles.help}>{help}</p>}
    </fieldset>
  )
}

export function FormError({ children }) {
  return children ? <p className={styles.formError} role="alert">{children}</p> : null
}

/** wide: preko cele širine forme */
export function SubmitButton({ sending, wide = true, children }) {
  return (
    <button
      className={`button button-coral ${styles.submit} ${wide ? styles.wide : ''}`}
      disabled={sending}
    >
      {sending ? 'Sačekaj...' : children}
    </button>
  )
}
