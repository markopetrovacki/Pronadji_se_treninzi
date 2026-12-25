import { useId, useState } from 'react'
import styles from './form.module.css'

// Sva polja primaju „error“ (tekst greške). Ako ga ima, polje postaje crveno.

/** Okvir oko svakog polja: naziv, unos, pomoćni tekst ili greška. */
function Field({ id, label, help, error, area, children }) {
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <label htmlFor={id} className={styles.label}>{label}</label>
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

export function TextField({ label, help, error, ...input }) {
  const id = useId()
  return (
    <Field id={id} label={label} help={help} error={error}>
      <input {...input} {...describe(id, help, error)} />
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

/** options: [{ value, label }] */
export function SelectField({ label, help, error, placeholder, options, ...input }) {
  const id = useId()
  return (
    <Field id={id} label={label} help={help} error={error}>
      <select defaultValue="" {...input} {...describe(id, help, error)}>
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

/** Izbor jedne ili više opcija u obliku dugmića. options: [{ value, label }] */
export function Choices({ label, name, options, error }) {
  const id = useId()
  return (
    <fieldset className={`${styles.field} ${error ? styles.invalid : ''}`}>
      <legend className={styles.label} style={{ marginBottom: 8 }}>{label}</legend>
      <div className={styles.choices}>
        {options.map((option) => (
          <label key={option.value} className={styles.choice}>
            <input type="checkbox" name={name} value={option.value} {...describe(id, null, error)} />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error && <p id={`${id}-info`} className={styles.error}>{error}</p>}
    </fieldset>
  )
}

export function FormError({ children }) {
  return children ? <p className={styles.formError} role="alert">{children}</p> : null
}

export function SubmitButton({ sending, children }) {
  return (
    <button className={`button button-coral ${styles.submit}`} disabled={sending}>
      {sending ? 'Sačekaj...' : children}
    </button>
  )
}
