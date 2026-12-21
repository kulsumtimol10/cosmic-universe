// Solar System coordinate origin inside the Milky Way's Orion Spur
// (Galactic Center / Sagittarius A* sits at [0, 0, 0])
export const SOL_ORIGIN = [1280.0, 16.0, 520.0];

export const SOLAR_BODIES = [
  {
    id: 'sun', name: 'The Sun', category: 'solar', realm: 'Solar System',
    type: 'G2V Main-Sequence Star', shaderType: 0, color: '#ffb84d',
    radius: 6.2, orbitR: 0, speed: 0, phase: 0, tilt: 0.12, spin: 0.04,
    minDist: 11.5, defaultDist: 23,
    desc: 'A blazing magnetic sphere of hydrogen and helium plasma containing 99.86% of the Solar System\'s mass. Its nuclear core fuses 600 million tons of hydrogen every second.',
    stats: [['Diameter', '1,392,700 km'], ['Surface Temp', '5,778 K'], ['Core Temp', '15,000,000 K'], ['Age', '4.6 Billion yrs']],
    children: ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
  },
  {
    id: 'mercury', name: 'Mercury', category: 'solar', realm: 'Solar System',
    type: 'Terrestrial Planet', shaderType: 1, color: '#a8a29e',
    radius: 0.62, orbitR: 13.5, speed: 0.62, phase: 0.8, tilt: 0.03, spin: 0.06, incl: 0.07,
    minDist: 1.5, defaultDist: 3.0,
    desc: 'The smallest and swiftest planet, racing around the Sun every 88 Earth days. Its ancient cratered silicate crust swings from 430 °C in daylight to -180 °C at night.',
    stats: [['Distance', '0.39 AU'], ['Diameter', '4,879 km'], ['Orbital Period', '88 days'], ['Moons', '0']]
  },
  {
    id: 'venus', name: 'Venus', category: 'solar', realm: 'Solar System',
    type: 'Terrestrial Planet', shaderType: 2, color: '#e6c280',
    radius: 1.12, orbitR: 20.0, speed: 0.44, phase: 2.35, tilt: 3.09, spin: -0.025, incl: 0.04,
    atmo: [1.0, 0.82, 0.48, 0.85],
    minDist: 2.4, defaultDist: 4.8,
    desc: 'Shrouded in golden super-rotating sulfuric acid clouds, Venus is a runaway greenhouse world with crushing surface pressures 92 times Earth\'s and scorching 465 °C temperatures.',
    stats: [['Distance', '0.72 AU'], ['Diameter', '12,104 km'], ['Surface Temp', '465 °C'], ['Rotation', 'Retrograde']]
  },
  {
    id: 'earth', name: 'Earth', category: 'solar', realm: 'Solar System',
    type: 'Oceanic Terrestrial World', shaderType: 3, color: '#4da6ff',
    radius: 1.24, orbitR: 28.5, speed: 0.31, phase: 4.15, tilt: 0.41, spin: 0.24, incl: 0.0,
    atmo: [0.30, 0.66, 1.25, 1.15],
    minDist: 2.3, defaultDist: 4.8,
    desc: 'Our pale blue dot — the only known harbor of life in the cosmos. Liquid water oceans glint beneath shifting clouds, auroras dance over its magnetic poles, and city lights trace coastlines on the night hemisphere.',
    stats: [['Distance', '1.00 AU'], ['Diameter', '12,742 km'], ['Atmosphere', '78% N₂, 21% O₂'], ['Natural Moons', '1 (The Moon)']],
    children: ['moon']
  },
  {
    id: 'moon', name: 'The Moon', category: 'solar', realm: 'Earth–Moon System', parent: 'earth',
    type: 'Natural Satellite', shaderType: 10, color: '#cbd5e1',
    radius: 0.34, orbitR: 3.1, speed: 1.45, phase: 1.1, tilt: 0.11, spin: 0.12, incl: 0.09,
    minDist: 0.9, defaultDist: 1.9,
    desc: 'Forged from a cataclysmic proto-planetary collision 4.5 billion years ago. Dark basaltic maria (ancient lava plains) contrast starkly against bright, heavily cratered highlands.',
    stats: [['Distance', '384,400 km'], ['Diameter', '3,474 km'], ['Orbit Period', '27.3 days'], ['Gravity', '0.165 g']]
  },
  {
    id: 'mars', name: 'Mars', category: 'solar', realm: 'Solar System',
    type: 'Terrestrial Desert Planet', shaderType: 4, color: '#e06d44',
    radius: 0.85, orbitR: 38.0, speed: 0.23, phase: 5.5, tilt: 0.44, spin: 0.22, incl: 0.03,
    atmo: [0.95, 0.54, 0.34, 0.55],
    minDist: 1.8, defaultDist: 3.7,
    desc: 'The Red Planet — home to Olympus Mons (the tallest volcano in the Solar System) and Valles Marineris, a canyon system spanning the width of the United States.',
    stats: [['Distance', '1.52 AU'], ['Diameter', '6,779 km'], ['Orbital Period', '687 days'], ['Moons', '2 (Phobos, Deimos)']],
    children: ['phobos', 'deimos']
  },
  {
    id: 'phobos', name: 'Phobos', category: 'solar', realm: 'Martian System', parent: 'mars',
    type: 'Inner Martian Moon', shaderType: 10, color: '#a89a8e',
    radius: 0.13, orbitR: 1.55, speed: 2.3, phase: 0.5, tilt: 0.0, spin: 0.4, incl: 0.05,
    minDist: 0.55, defaultDist: 1.2,
    desc: 'A dark, grooved moon skimming just 6,000 km above Mars — rising in the west and setting in the east twice every Martian day.',
    stats: [['Mean Radius', '11.2 km'], ['Orbit Period', '7h 39m'], ['Composition', 'Carbonaceous'], ['Fate', 'Spiral inward']]
  },
  {
    id: 'deimos', name: 'Deimos', category: 'solar', realm: 'Martian System', parent: 'mars',
    type: 'Outer Martian Moon', shaderType: 10, color: '#b4a596',
    radius: 0.10, orbitR: 2.35, speed: 1.2, phase: 3.4, tilt: 0.0, spin: 0.25, incl: 0.08,
    minDist: 0.5, defaultDist: 1.1,
    desc: 'The smaller, smoother outer moon of Mars, slowly spiraling outward like Earth\'s Moon.',
    stats: [['Mean Radius', '6.2 km'], ['Orbit Period', '30.3 hrs'], ['Distance', '23,460 km'], ['Albedo', '0.068']]
  },
  {
    id: 'jupiter', name: 'Jupiter', category: 'solar', realm: 'Solar System',
    type: 'Gas Giant', shaderType: 5, color: '#e2a973',
    radius: 3.55, orbitR: 68.0, speed: 0.115, phase: 1.25, tilt: 0.05, spin: 0.52, incl: 0.02,
    atmo: [0.86, 0.74, 0.58, 0.48],
    minDist: 6.4, defaultDist: 13.5,
    desc: 'King of the planets — more than twice as massive as all other planets combined. Supersonic zonal winds sculpt swirling ammonia cloud bands and the centuries-old Great Red Spot anticyclone.',
    stats: [['Distance', '5.20 AU'], ['Diameter', '139,820 km'], ['Day Length', '9h 55m'], ['Known Moons', '95']],
    children: ['io', 'europa', 'ganymede', 'callisto']
  },
  {
    id: 'io', name: 'Io', category: 'solar', realm: 'Jovian System', parent: 'jupiter',
    type: 'Volcanic Galilean Moon', shaderType: 11, color: '#f2cc59',
    radius: 0.34, orbitR: 5.1, speed: 1.85, phase: 0.4, tilt: 0.0, spin: 0.3, incl: 0.01,
    minDist: 0.9, defaultDist: 2.0,
    desc: 'The most volcanically active body in the Solar System, kneaded relentlessly by Jupiter\'s immense tidal gravity with over 400 active sulfur volcanoes.',
    stats: [['Diameter', '3,643 km'], ['Orbit Period', '1.77 days'], ['Volcanoes', '400+ active'], ['Surface', 'Sulfur & silicate']]
  },
  {
    id: 'europa', name: 'Europa', category: 'solar', realm: 'Jovian System', parent: 'jupiter',
    type: 'Oceanic Ice Moon', shaderType: 12, color: '#dbe4ee',
    radius: 0.30, orbitR: 6.4, speed: 1.32, phase: 2.2, tilt: 0.0, spin: 0.24, incl: 0.02,
    minDist: 0.85, defaultDist: 1.9,
    desc: 'Beneath Europa\'s fractured, reddish-streaked shell of water ice lies a salty global subsurface ocean containing twice as much water as all of Earth\'s oceans.',
    stats: [['Diameter', '3,121 km'], ['Orbit Period', '3.55 days'], ['Ocean Depth', '~100 km'], ['Ice Shell', '15–25 km']]
  },
  {
    id: 'ganymede', name: 'Ganymede', category: 'solar', realm: 'Jovian System', parent: 'jupiter',
    type: 'Largest Moon in Solar System', shaderType: 10, color: '#b5aa9c',
    radius: 0.45, orbitR: 7.9, speed: 0.92, phase: 4.1, tilt: 0.0, spin: 0.18, incl: 0.01,
    minDist: 1.05, defaultDist: 2.3,
    desc: 'Larger than planet Mercury and the only known moon with its own internally generated magnetosphere, casting glowing auroral ribbons across its icy poles.',
    stats: [['Diameter', '5,268 km'], ['Orbit Period', '7.15 days'], ['Magnetosphere', 'Yes'], ['Rank', '#1 Largest Moon']]
  },
  {
    id: 'callisto', name: 'Callisto', category: 'solar', realm: 'Jovian System', parent: 'jupiter',
    type: 'Ancient Cratered Ice Moon', shaderType: 10, color: '#8a8278',
    radius: 0.41, orbitR: 9.7, speed: 0.62, phase: 5.5, tilt: 0.0, spin: 0.14, incl: 0.02,
    minDist: 1.0, defaultDist: 2.2,
    desc: 'Orbiting outside Jupiter\'s fiercest radiation belts, Callisto preserves the oldest, most heavily cratered surface in the Solar System.',
    stats: [['Diameter', '4,820 km'], ['Orbit Period', '16.7 days'], ['Surface Age', '~4 Billion yrs'], ['Radiation', 'Low']]
  },
  {
    id: 'saturn', name: 'Saturn', category: 'solar', realm: 'Solar System',
    type: 'Ringed Gas Giant', shaderType: 6, color: '#edd498',
    radius: 2.95, orbitR: 98.0, speed: 0.075, phase: 3.15, tilt: 0.466, spin: 0.46, incl: 0.04,
    atmo: [0.92, 0.83, 0.62, 0.52], hasRings: true, ringType: 0,
    minDist: 6.2, defaultDist: 14.8, defaultPitch: 0.44,
    desc: 'The jewel of the Solar System — crowned by an immense 282,000 km system of shimmering water-ice rings divided by the crisp Cassini Division and Encke Gap, casting delicate shadow bands onto its golden atmosphere.',
    stats: [['Distance', '9.58 AU'], ['Diameter', '116,460 km'], ['Ring Span', '282,000 km'], ['Known Moons', '146']],
    children: ['enceladus', 'titan']
  },
  {
    id: 'enceladus', name: 'Enceladus', category: 'solar', realm: 'Saturnian System', parent: 'saturn',
    type: 'Cryovolcanic Ice Moon', shaderType: 14, color: '#eef6ff',
    radius: 0.24, orbitR: 8.2, speed: 1.55, phase: 1.8, tilt: 0.0, spin: 0.28, incl: 0.01,
    minDist: 0.75, defaultDist: 1.7,
    desc: 'A dazzling snow-white moon whose south-polar tiger-stripe geysers blast towering plumes of subsurface ocean water and organic molecules directly into Saturn\'s E ring.',
    stats: [['Diameter', '504 km'], ['Albedo', '0.99 (Brightest)'], ['Geysers', 'Hydrothermal'], ['Orbit Period', '1.37 days']]
  },
  {
    id: 'titan', name: 'Titan', category: 'solar', realm: 'Saturnian System', parent: 'saturn',
    type: 'Atmospheric Moon', shaderType: 13, color: '#e5a44c',
    radius: 0.46, orbitR: 10.6, speed: 0.78, phase: 4.7, tilt: 0.0, spin: 0.16, incl: 0.02,
    atmo: [0.98, 0.68, 0.30, 0.85],
    minDist: 1.1, defaultDist: 2.5,
    desc: 'Wrapped in a thick golden nitrogen-methane haze, Titan is the only world besides Earth with stable rivers, rainstorms, and vast seas on its surface — filled with liquid methane and ethane.',
    stats: [['Diameter', '5,150 km'], ['Surface Pressure', '1.45 atm'], ['Surface Temp', '-179 °C'], ['Seas', 'Liquid Methane']]
  },
  {
    id: 'uranus', name: 'Uranus', category: 'solar', realm: 'Solar System',
    type: 'Ice Giant', shaderType: 7, color: '#7dd8e6',
    radius: 1.95, orbitR: 126.0, speed: 0.048, phase: 5.2, tilt: 1.706, spin: -0.32, incl: 0.02,
    atmo: [0.54, 0.88, 0.98, 0.72], hasRings: true, ringType: 1,
    minDist: 4.1, defaultDist: 9.2,
    desc: 'A pale aquamarine ice giant knocked completely onto its side with a 97.8° axial tilt — rolling around the Sun with vertical icy rings and 42-year-long polar seasons.',
    stats: [['Distance', '19.2 AU'], ['Diameter', '50,724 km'], ['Axial Tilt', '97.8°'], ['Orbital Period', '84 years']],
    children: ['titania']
  },
  {
    id: 'titania', name: 'Titania', category: 'solar', realm: 'Uranian System', parent: 'uranus',
    type: 'Largest Uranian Moon', shaderType: 14, color: '#c4ccd6',
    radius: 0.25, orbitR: 4.8, speed: 1.1, phase: 2.5, tilt: 0.0, spin: 0.2, incl: 1.70,
    minDist: 0.75, defaultDist: 1.8,
    desc: 'The largest moon of Uranus, scarred by colossal fault canyons formed when its interior froze and expanded billions of years ago.',
    stats: [['Diameter', '1,578 km'], ['Orbit Period', '8.7 days'], ['Composition', '50% Ice, 50% Rock'], ['Temp', '-203 °C']]
  },
  {
    id: 'neptune', name: 'Neptune', category: 'solar', realm: 'Solar System',
    type: 'Ice Giant', shaderType: 8, color: '#3b7cff',
    radius: 1.90, orbitR: 150.0, speed: 0.034, phase: 0.55, tilt: 0.49, spin: 0.34, incl: 0.03,
    atmo: [0.24, 0.56, 1.25, 0.86],
    minDist: 3.9, defaultDist: 8.6,
    desc: 'The windiest planet in the Solar System — supersonic methane gales whip across its deep cobalt atmosphere at over 2,100 km/h beneath streaking white high-altitude cirrus clouds.',
    stats: [['Distance', '30.1 AU'], ['Diameter', '49,244 km'], ['Peak Winds', '2,100 km/h'], ['Orbital Period', '165 years']],
    children: ['triton']
  },
  {
    id: 'triton', name: 'Triton', category: 'solar', realm: 'Neptunian System', parent: 'neptune',
    type: 'Retrograde Kuiper Moon', shaderType: 14, color: '#d8cfd2',
    radius: 0.32, orbitR: 4.6, speed: -1.15, phase: 3.9, tilt: 0.0, spin: 0.2, incl: 0.42,
    minDist: 0.9, defaultDist: 2.0,
    desc: 'Orbiting Neptune backward, Triton is a captured Kuiper Belt dwarf world with cantaloupe-textured nitrogen ice plains and active dark nitrogen geysers.',
    stats: [['Diameter', '2,707 km'], ['Orbit', 'Retrograde'], ['Surface Temp', '-235 °C'], ['Origin', 'Kuiper Belt']]
  },
  {
    id: 'pluto', name: 'Pluto', category: 'solar', realm: 'Kuiper Belt',
    type: 'Dwarf Planet', shaderType: 9, color: '#d6baa8',
    radius: 0.46, orbitR: 174.0, speed: 0.024, phase: 2.45, tilt: 2.13, spin: -0.16, incl: 0.29, ecc: 0.18,
    atmo: [0.42, 0.68, 0.95, 0.35],
    minDist: 1.2, defaultDist: 2.8,
    desc: 'An icy Kuiper Belt binary world adorned with Tombaugh Regio — a vast, convecting heart-shaped glacier of frozen nitrogen framed by rugged water-ice mountains and a delicate blue haze.',
    stats: [['Distance', '39.5 AU'], ['Diameter', '2,377 km'], ['Orbital Period', '248 years'], ['Orbital Tilt', '17.1°']],
    children: ['charon']
  },
  {
    id: 'charon', name: 'Charon', category: 'solar', realm: 'Pluto–Charon Binary', parent: 'pluto',
    type: 'Binary Companion Moon', shaderType: 10, color: '#9ca3af',
    radius: 0.24, orbitR: 1.35, speed: 1.1, phase: 0.7, tilt: 0.0, spin: 0.16, incl: 0.29,
    minDist: 0.65, defaultDist: 1.5,
    desc: 'Half the diameter of Pluto itself — the two worlds are mutually tidally locked, forever facing each other around a shared center of mass in empty space.',
    stats: [['Diameter', '1,212 km'], ['Distance', '19,591 km'], ['Lock', 'Mutual Tidal'], ['North Pole', 'Mordor Macula']]
  },
  {
    id: 'comet', name: 'Comet Halley', category: 'solar', realm: 'Solar System',
    type: 'Periodic Comet', shaderType: 14, color: '#7dd3fc',
    radius: 0.18, orbitR: 92.0, speed: 0.18, phase: 0.62, tilt: 0.0, spin: 0.8, incl: 0.44, ecc: 0.78, isComet: true,
    minDist: 2.0, defaultDist: 10.5,
    desc: 'An ancient icy relic from the dawn of the Solar System. Solar radiation vaporizes its nucleus into twin sweeping tails: an electric-blue plasma ion tail and a golden dust trail.',
    stats: [['Period', '75–76 years'], ['Nucleus', '15 × 8 km'], ['Perihelion', '0.59 AU'], ['Next Return', 'July 2061']]
  }
];
