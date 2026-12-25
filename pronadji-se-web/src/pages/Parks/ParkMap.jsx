import { Link } from 'react-router'
import { formatNumber } from '../../format.js'
import { OUTLINE } from './outline.js'
import styles from './ParkMap.module.css'
import { PARKS_PAGE, positionOf } from './parks.js'

/** Da li je odmah desno od ovog pina pin drugog grada, koji bi prekrio ime */
const isCrowded = ({ park, position }, pins) => pins.some((other) => {
  const right = parseFloat(other.position.left) - parseFloat(position.left)
  const down = parseFloat(other.position.top) - parseFloat(position.top)
  return other.park.city !== park.city && right > 0 && right < 24 && Math.abs(down) < 5
})

/**
 * Mapa Srbije sa pinovima. Broj na pinu je mesto na rang listi.
 * linked: pin vodi na stranicu sa parkovima, umesto da bira park na ovoj
 */
export default function ParkMap({ parks, selected, onSelect, linked }) {
  // Bolje rangirani se crtaju poslednji, da budu iznad; ime grada piše samo uz njegov prvi pin
  const pins = parks.map((park) => ({ park, position: positionOf(park) })).filter((pin) => pin.position)
  const named = new Set()
  const cities = pins.filter(({ park }) => !named.has(park.city) && named.add(park.city))
  return (
    <div className={`${styles.map} ${linked ? styles.small : ''}`} role="group" aria-label="Mapa parkova u Srbiji">
      <svg viewBox="0 0 560 740" aria-hidden="true"><path d={OUTLINE} /></svg>
      {cities.map((pin) => (
        <span key={pin.park.city} className={`${styles.city} ${isCrowded(pin, pins) ? styles.before : ''}`} style={pin.position} aria-hidden="true">
          {pin.park.city}
        </span>
      ))}
      {pins.toReversed().map(({ park, position }) => {
        const label = `${park.rank}. ${park.name}, ${park.city}`
        if (linked) {
          return <Link key={park.id} to={`${PARKS_PAGE}?park=${park.id}`} className={styles.pin} style={position} aria-label={label} title={park.name}>{park.rank}</Link>
        }
        return (
          <button key={park.id} type="button" className={styles.pin} style={position} aria-label={label} title={park.name} aria-pressed={park.id === selected?.id} onClick={() => onSelect(park)}>
            {park.rank}
          </button>
        )
      })}
      {selected && positionOf(selected) && (
        <span className={styles.bubble} style={positionOf(selected)} aria-hidden="true">
          {selected.name.split(' – ')[0]}{selected.rating !== null && ` · ${formatNumber(selected.rating, 1)}`}
        </span>
      )}
    </div>
  )
}
