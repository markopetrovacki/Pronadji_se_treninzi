// Primer nedeljnog rasporeda za odeljak „Napravi svoj plan treninga“. Pravi planovi su na /moj-plan/gotovi.

export const TYPES = { snaga: 'Snaga', trcanje: 'Trčanje', street: 'Street workout', kondicija: 'Kondicija', zdravlje: 'Pokretljivost', odmor: 'Odmor' }

export const OPTIONS = {
  goal: ['Cilj', { strength: 'Snaga', endurance: 'Kondicija', health: 'Zdravlje' }],
  place: ['Mesto', { home: 'Kod kuće', gym: 'Teretana', outdoor: 'Napolju' }],
  days: ['Dana nedeljno', { 3: '3', 4: '4', 5: '5' }],
  level: ['Nivo', { beginner: 'Početnik', intermediate: 'Srednji' }],
}
const LEVELS = { beginner: 'Početni', intermediate: 'Srednji' }

// Koji dani u nedelji su za trening; između težih treninga uvek ima odmora
const DAYS = { 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5] }

// [vrsta, naziv]: prva tri su najvažnija, pa su u planu i kad ima samo tri dana
const SESSIONS = {
  strength: {
    home: [['snaga', 'Gornji deo tela'], ['snaga', 'Donji deo tela'], ['snaga', 'Celo telo'], ['kondicija', 'Kružni trening'], ['zdravlje', 'Trup i istezanje']],
    gym: [['snaga', 'Grudi i leđa'], ['snaga', 'Noge i trup'], ['snaga', 'Ramena i ruke'], ['snaga', 'Celo telo'], ['kondicija', 'Veslanje i bicikl']],
    outdoor: [['street', 'Zgibovi i sklekovi'], ['street', 'Noge i trup'], ['street', 'Propadanja i zgibovi'], ['trcanje', 'Lagano trčanje'], ['street', 'Celo telo u parku']],
  },
  endurance: {
    home: [['kondicija', 'Intervalni trening'], ['snaga', 'Celo telo'], ['kondicija', 'Kružni trening'], ['kondicija', 'Preskakanje konopca'], ['zdravlje', 'Istezanje']],
    gym: [['kondicija', 'Intervali na traci'], ['snaga', 'Celo telo'], ['kondicija', 'Veslanje'], ['kondicija', 'Bicikl'], ['snaga', 'Noge i trup']],
    outdoor: [['trcanje', 'Lagano trčanje'], ['street', 'Celo telo u parku'], ['trcanje', 'Intervali'], ['trcanje', 'Duže trčanje'], ['zdravlje', 'Brza šetnja i istezanje']],
  },
  health: {
    home: [['snaga', 'Celo telo'], ['zdravlje', 'Istezanje i disanje'], ['kondicija', 'Lagani kružni trening'], ['zdravlje', 'Vežbe za leđa'], ['snaga', 'Noge i trup']],
    gym: [['snaga', 'Celo telo'], ['kondicija', 'Bicikl laganim tempom'], ['snaga', 'Leđa i trup'], ['zdravlje', 'Istezanje'], ['kondicija', 'Brzi hod na traci']],
    outdoor: [['trcanje', 'Hod i trčanje'], ['street', 'Lagane vežbe u parku'], ['trcanje', 'Lagano trčanje'], ['zdravlje', 'Istezanje'], ['kondicija', 'Brza šetnja']],
  },
}
const REST = ['Oporavak', 'Šetnja ili istezanje', 'Bez treninga']

/** Sedam dana od ponedeljka: { type, title, minutes, level } */
export function weekFor({ goal, place, days, level }) {
  let rests = 0
  return Array.from({ length: 7 }, (_, day) => {
    const training = DAYS[days].indexOf(day)
    if (training < 0) return { type: 'odmor', title: REST[rests++ % REST.length] }
    const [type, title] = SESSIONS[goal][place][training]
    return { type, title, minutes: type === 'zdravlje' ? 30 : level === 'beginner' ? 45 : 60, level: LEVELS[level] }
  })
}
