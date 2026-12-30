import { useState } from 'react'
import { Link } from 'react-router'
import styles from './Faq.module.css'

const QUESTIONS = [
  ['Da li je korišćenje sajta besplatno i kako se sajt održava?', 'Korišćenje stranice i svih funkcionalnosti je besplatno – i za korisnike i za trenere. Kada sajt bude imao više korisnika i personalnih trenera, treneri će plaćati određeni vid pretplate (trenutno je plan 10 € ili 15 €, a cena će zavisiti od troškova tehničkog održavanja sajta). Cilj nam je da širimo pozitivnu svest o treningu, a ne da gledamo samo na profit.'],
  ['Da li će na sajtu biti reklama?', 'Ukoliko u narednom periodu skupimo dovoljan broj korisnika da sajt postane zanimljiv manjim ili većim kompanijama, moguće je da će se na stranici pojaviti reklame. Reklame će se odnositi isključivo na sport i na proizvode koji su provereni i dobri za većinu ljudi.'],
  ['Da li će se korišćenje naplaćivati i običnim korisnicima?', 'Za sada ne – i trudićemo se da tako ostane i u budućnosti.'],
  ['Kako da znam šta je BMI i kako da izračunam ostale parametre za vizuelni prikaz?', 'BMI (indeks telesne mase) pokazuje odnos telesne mase i visine: masa u kilogramima se deli kvadratom visine u metrima, a na sajtu se računa automatski čim uneseš ta dva podatka. Za vizuelni prikaz su potrebne visina i telesna masa, kao i obimi ramena, grudi, struka, kukova, ruku, butina i listova. Procenat masti nije obavezan. Dok ne uneseš obime, prikaz je samo procena na osnovu visine i telesne mase.'],
  ['Kako najbrže da smršam?', 'Na ovo pitanje ima mnogo tačnih odgovora, ali to nije poenta ove stranice. Cilj nije da se spremiš za slavu, svadbu ili neku drugu proslavu da bi svi pričali o tebi. Cilj je da promeniš ustaljene navike, naučiš da sladoled ili sok nisu najbolji prijatelji kada si nervozan/na, i da kroz godinu ili dve savladaš svoje blokade – i više nikada ne postaviš ovo pitanje.'],
  ['Koliko puta nedeljno treba da idem u teretanu i šta da treniram?', 'Zavisi od tvoje fizičke spreme. Ako si na samom početku, 3 ili 4 treninga nedeljno su i više nego dovoljno, jer je odmor mišića jednako važan kao i sam trening.'],
  ['Kilaža ili broj ponavljanja?', 'Ni na ovo pitanje ne postoji jedan tačan odgovor. Zavisi od tela do tela i od toga šta tebi lično više prija.'],
]

export default function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section className={`container ${styles.faq}`}>
      <div className={styles.intro}>
        <span className={styles.badge}>Pitanja i odgovori</span>
        <h2>Česta pitanja</h2>
        <p>
          Pitanja koja najčešće dobijam od porodice i prijatelja – sa iskrenim odgovorima o tome
          kako sajt funkcioniše i čemu služi.
        </p>
        <div className={styles.more}>
          <h3>Nisi pronašao odgovor?</h3>
          <p>Pošalji nam svoje pitanje kroz formu „Podeli svoje mišljenje“ na dnu stranice.</p>
          <Link to="#podeli-misljenje" className="button button-coral">Postavi pitanje →</Link>
        </div>
      </div>
      <div className={styles.list}>
        {QUESTIONS.map(([question, answer], index) => {
          const isOpen = open === index
          return (
            <div key={question} className={`${styles.item} ${isOpen ? styles.open : ''}`}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`odgovor-${index}`}
                  onClick={() => setOpen(isOpen ? null : index)}
                >
                  {question}
                  <span className={styles.icon}>
                    {isOpen ? (
                      <img src="/ikone/zatvori.svg" width="14" height="14" alt="" />
                    ) : (
                      <picture>
                        <source media="(max-width: 767px)" srcSet="/ikone/plus-telefon.svg" />
                        <img src="/ikone/plus.svg" alt="" />
                      </picture>
                    )}
                  </span>
                </button>
              </h3>
              <p id={`odgovor-${index}`} hidden={!isOpen}>{answer}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
