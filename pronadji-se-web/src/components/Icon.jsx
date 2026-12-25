/** Ukrasna ikona iz public/ikone. Bez opisa, jer tekst uz nju već govori šta je. */
export default function Icon({ name, size }) {
  return <img src={`/ikone/${name}.svg`} width={size} height={size} alt="" />
}
