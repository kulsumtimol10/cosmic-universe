/**
 * Astronomical, physical, and NASA JPL J2000 orbital constants.
 * Orbital elements source: E. M. Standish (NASA JPL), Table 1 (1800–2050 AD).
 */

export const AU_KM = 149_597_870.7;
export const MU_SUN_KM3_S2 = 1.32712440018e11;
export const MU_EARTH_KM3_S2 = 3.986004418e5;
export const C_KM_S = 299_792.458;
export const J2000_JD = 2451545.0;
export const DEG_TO_RAD = Math.PI / 180;
export const RAD_TO_DEG = 180 / Math.PI;
export const OBLIQUITY_J2000_DEG = 23.4392911;

/**
 * Explorer-scale conversion helpers.
 * Preserves relative planetary hierarchy and keeps inner/outer Solar System
 * dramatic both in wide overview and close-up inspection.
 */
export const SCALE_CONFIG = {
  explorer: {
    // r_scene = SUN_CLEARANCE + ORBIT_K * (r_AU ^ ORBIT_EXP)
    sunRadius: 11.5,
    orbitOffset: 20.0,
    orbitScale: 58.0,
    orbitExponent: 0.62,
    // Planet visual radii in scene units (proportional hierarchy, crisp silhouettes)
    planetRadii: {
      mercury: 0.72,
      venus: 1.55,
      earth: 1.68,
      mars: 1.05,
      jupiter: 5.4,
      saturn: 4.55,
      uranus: 2.55,
      neptune: 2.48,
      pluto: 0.56
    }
  },
  trueScale: {
    // 1 scene unit = 10,000 km (Earth radius = 0.6371, 1 AU = 14,959.787 units)
    kmPerUnit: 10_000
  }
};

export const SUN_DATA = {
  id: 'sun',
  name: 'The Sun',
  classification: 'G2V Main-Sequence Star',
  radiusKm: 695_700,
  massKg: '1.9885 × 10³⁰',
  surfaceGravityMs2: 274.0,
  escapeVelocityKmS: 617.7,
  rotationPeriodHours: 609.12, // ~25.38 days equatorial
  axialTiltDeg: 7.25,
  meanTempK: 5778,
  colorHex: '#ffb95e',
  description:
    'Contains 99.86% of the Solar System’s mass. Nuclear fusion in its 15-million-kelvin core powers every planetary climate, magnetosphere, and interplanetary trajectory.'
};

export const PLANETS = [
  {
    id: 'mercury',
    name: 'Mercury',
    classification: 'Terrestrial Planet',
    radiusKm: 2439.7,
    oblateness: 0.0,
    massKg: '3.301 × 10²³',
    surfaceGravityMs2: 3.7,
    escapeVelocityKmS: 4.25,
    rotationPeriodHours: 1407.6,
    axialTiltDeg: 0.034,
    orbitalPeriodDays: 87.969,
    meanTempK: 440,
    colorHex: '#b2aba1',
    orbitColor: '#989087',
    texture: './textures/2k_mercury.jpg',
    brdfMode: 1, // Lommel-Seeliger airless regolith
    bumpScale: 0.018,
    atmosphere: null,
    j2000: {
      a: 0.38709927, aDot: 0.00000037,
      e: 0.20563593, eDot: 0.00001906,
      I: 7.00497902, IDot: -0.00594749,
      L: 252.25032350, LDot: 149472.67411175,
      wBar: 77.45779628, wBarDot: 0.16047689,
      O: 48.33076593, ODot: -0.12534081
    },
    description:
      'Innermost, fastest, and most eccentric major planet. Locked in a 3:2 spin-orbit resonance with extreme 600 K day-night swings across its heavily cratered silicate crust.'
  },
  {
    id: 'venus',
    name: 'Venus',
    classification: 'Terrestrial Planet',
    radiusKm: 6051.8,
    oblateness: 0.0,
    massKg: '4.867 × 10²⁴',
    surfaceGravityMs2: 8.87,
    escapeVelocityKmS: 10.36,
    rotationPeriodHours: -5832.5, // retrograde
    axialTiltDeg: 177.36,
    orbitalPeriodDays: 224.701,
    meanTempK: 737,
    colorHex: '#e6c387',
    orbitColor: '#d2ad74',
    texture: './textures/2k_venus_atmosphere.jpg',
    surfaceTexture: './textures/2k_venus_surface.jpg',
    brdfMode: 0,
    bumpScale: 0.004,
    atmosphere: {
      scale: 1.045,
      rayleighColor: [0.95, 0.72, 0.36],
      mieColor: [1.0, 0.88, 0.62],
      intensity: 1.15,
      density: 1.35,
      sunsetTint: [1.0, 0.56, 0.2]
    },
    j2000: {
      a: 0.72333566, aDot: 0.00000390,
      e: 0.00677672, eDot: -0.00004107,
      I: 3.39467605, IDot: -0.00078890,
      L: 181.97909950, LDot: 58517.81538729,
      wBar: 131.60246718, wBarDot: 0.00268329,
      O: 76.67984255, ODot: -0.27769418
    },
    description:
      'Shrouded in super-rotating sulfuric-acid cloud decks that circle the planet every 4 days above a 92-bar runaway greenhouse surface hot enough to melt lead.'
  },
  {
    id: 'earth',
    name: 'Earth',
    classification: 'Oceanic Terrestrial Planet',
    radiusKm: 6371.0,
    oblateness: 0.00335,
    massKg: '5.972 × 10²⁴',
    surfaceGravityMs2: 9.807,
    escapeVelocityKmS: 11.186,
    rotationPeriodHours: 23.9345,
    axialTiltDeg: 23.4393,
    orbitalPeriodDays: 365.256,
    meanTempK: 288,
    colorHex: '#4fa4ff',
    orbitColor: '#3f8cff',
    texture: './textures/2k_earth_daymap.jpg',
    nightTexture: './textures/2k_earth_nightmap.jpg',
    cloudsTexture: './textures/2k_earth_clouds.jpg',
    normalTexture: './textures/earth_normal_2048.jpg',
    specularTexture: './textures/earth_specular_2048.jpg',
    isEarth: true,
    atmosphere: {
      scale: 1.045,
      rayleighColor: [0.22, 0.54, 1.0],
      mieColor: [0.82, 0.9, 1.0],
      intensity: 1.18,
      density: 1.12,
      sunsetTint: [1.0, 0.44, 0.14]
    },
    j2000: {
      a: 1.00000261, aDot: 0.00000562,
      e: 0.01671123, eDot: -0.00004392,
      I: -0.00001531, IDot: -0.01294668,
      L: 100.46457166, LDot: 35999.37244981,
      wBar: 102.93768193, wBarDot: 0.32327364,
      O: 0.0, ODot: 0.0
    },
    description:
      'Active plate tectonics, liquid water oceans covering 71% of the crust, a dipolar magnetosphere, and a nitrogen-oxygen atmosphere shielding life — and humanity’s orbital launchpad.'
  },
  {
    id: 'mars',
    name: 'Mars',
    classification: 'Terrestrial Planet',
    radiusKm: 3389.5,
    oblateness: 0.00589,
    massKg: '6.417 × 10²³',
    surfaceGravityMs2: 3.721,
    escapeVelocityKmS: 5.027,
    rotationPeriodHours: 24.6229,
    axialTiltDeg: 25.19,
    orbitalPeriodDays: 686.98,
    meanTempK: 210,
    colorHex: '#d96b43',
    orbitColor: '#c95c38',
    texture: './textures/2k_mars.jpg',
    brdfMode: 0,
    bumpScale: 0.016,
    atmosphere: {
      scale: 1.032,
      rayleighColor: [0.88, 0.48, 0.28],
      mieColor: [0.68, 0.78, 0.95], // authentic Martian blue twilight forward scatter
      intensity: 0.72,
      density: 0.82,
      sunsetTint: [0.46, 0.64, 0.92]
    },
    j2000: {
      a: 1.52371034, aDot: 0.00001847,
      e: 0.09339410, eDot: 0.00007882,
      I: 1.84969142, IDot: -0.00813131,
      L: -4.55343205, LDot: 19140.30268499,
      wBar: -23.94362959, wBarDot: 0.44441088,
      O: 49.55953891, ODot: -0.29257343
    },
    description:
      'Home to Olympus Mons (21.9 km) and the 4,000 km Valles Marineris canyon. Prime target for human interplanetary Hohmann transfer missions every 26-month synodic window.'
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    classification: 'Gas Giant',
    radiusKm: 69_911,
    oblateness: 0.06487,
    massKg: '1.898 × 10²⁷',
    surfaceGravityMs2: 24.79,
    escapeVelocityKmS: 59.5,
    rotationPeriodHours: 9.925,
    axialTiltDeg: 3.13,
    orbitalPeriodDays: 4332.59,
    meanTempK: 165,
    colorHex: '#d7a97e',
    orbitColor: '#c89a6e',
    texture: './textures/2k_jupiter.jpg',
    brdfMode: 2, // gas giant limb darkening
    bumpScale: 0.003,
    atmosphere: {
      scale: 1.022,
      rayleighColor: [0.82, 0.7, 0.56],
      mieColor: [0.95, 0.85, 0.72],
      intensity: 0.34,
      density: 0.75,
      sunsetTint: [0.88, 0.52, 0.28]
    },
    j2000: {
      a: 5.20288700, aDot: -0.00011607,
      e: 0.04838624, eDot: -0.00013253,
      I: 1.30439695, IDot: -0.00183714,
      L: 34.39644051, LDot: 3034.74612775,
      wBar: 14.72847983, wBarDot: 0.21252668,
      O: 100.47390909, ODot: 0.20469106
    },
    description:
      'Most massive planet in the Solar System — more than twice all others combined. Its rapid 9.9-hour spin flattens the poles noticeably and drives anticyclonic storms like the Great Red Spot.'
  },
  {
    id: 'saturn',
    name: 'Saturn',
    classification: 'Ringed Gas Giant',
    radiusKm: 58_232,
    oblateness: 0.09796,
    massKg: '5.683 × 10²⁶',
    surfaceGravityMs2: 10.44,
    escapeVelocityKmS: 35.5,
    rotationPeriodHours: 10.656,
    axialTiltDeg: 26.73,
    orbitalPeriodDays: 10759.22,
    meanTempK: 134,
    colorHex: '#e7cf9b',
    orbitColor: '#d7be89',
    texture: './textures/2k_saturn.jpg',
    brdfMode: 2,
    bumpScale: 0.002,
    rings: {
      texture: './textures/2k_saturn_ring_alpha.png',
      innerRatio: 1.24,
      outerRatio: 2.32,
      opacity: 0.96,
      tint: [0.96, 0.91, 0.81]
    },
    atmosphere: {
      scale: 1.024,
      rayleighColor: [0.88, 0.78, 0.56],
      mieColor: [0.96, 0.9, 0.74],
      intensity: 0.36,
      density: 0.72,
      sunsetTint: [0.92, 0.62, 0.34]
    },
    j2000: {
      a: 9.53667594, aDot: -0.00125060,
      e: 0.05386179, eDot: -0.00050991,
      I: 2.48599187, IDot: 0.00193609,
      L: 49.95424423, LDot: 1222.49362201,
      wBar: 92.59887831, wBarDot: -0.41897216,
      O: 113.66242448, ODot: -0.28867794
    },
    description:
      'Adorned by an icy 282,000 km ring system only ~10 meters thick, sculpted by resonances into the C, B, A, and F rings and divided by the 4,800 km Cassini Division.'
  },
  {
    id: 'uranus',
    name: 'Uranus',
    classification: 'Ice Giant',
    radiusKm: 25_362,
    oblateness: 0.0229,
    massKg: '8.681 × 10²⁵',
    surfaceGravityMs2: 8.69,
    escapeVelocityKmS: 21.3,
    rotationPeriodHours: -17.24,
    axialTiltDeg: 97.77,
    orbitalPeriodDays: 30688.5,
    meanTempK: 76,
    colorHex: '#84d9e3',
    orbitColor: '#69c2cf',
    texture: './textures/2k_uranus.jpg',
    brdfMode: 2,
    bumpScale: 0.001,
    rings: {
      texture: './textures/2k_saturn_ring_alpha.png',
      innerRatio: 1.52,
      outerRatio: 2.02,
      opacity: 0.24,
      tint: [0.68, 0.88, 0.96]
    },
    atmosphere: {
      scale: 1.036,
      rayleighColor: [0.46, 0.86, 0.94],
      mieColor: [0.76, 0.95, 1.0],
      intensity: 0.85,
      density: 0.95,
      sunsetTint: [0.48, 0.78, 0.92]
    },
    j2000: {
      a: 19.18916464, aDot: -0.00196176,
      e: 0.04725744, eDot: -0.00004397,
      I: 0.77263783, IDot: -0.00242939,
      L: 313.23810451, LDot: 428.48202785,
      wBar: 170.95427630, wBarDot: 0.40805281,
      O: 74.01692503, ODot: 0.04240589
    },
    description:
      'Tilted 97.77° onto its side — likely from a colossal protoplanetary collision — causing its poles to experience 42-year-long summers and winters.'
  },
  {
    id: 'neptune',
    name: 'Neptune',
    classification: 'Ice Giant',
    radiusKm: 24_622,
    oblateness: 0.0171,
    massKg: '1.024 × 10²⁶',
    surfaceGravityMs2: 11.15,
    escapeVelocityKmS: 23.5,
    rotationPeriodHours: 16.11,
    axialTiltDeg: 28.32,
    orbitalPeriodDays: 60195,
    meanTempK: 72,
    colorHex: '#4674f5',
    orbitColor: '#3a66e6',
    texture: './textures/2k_neptune.jpg',
    brdfMode: 2,
    bumpScale: 0.002,
    atmosphere: {
      scale: 1.038,
      rayleighColor: [0.22, 0.48, 1.0],
      mieColor: [0.64, 0.8, 1.0],
      intensity: 1.05,
      density: 1.0,
      sunsetTint: [0.35, 0.56, 1.0]
    },
    j2000: {
      a: 30.06992276, aDot: 0.00026291,
      e: 0.00859048, eDot: 0.00005105,
      I: 1.77004347, IDot: 0.00035372,
      L: -55.12002969, LDot: 218.45945325,
      wBar: 44.96476227, wBarDot: -0.32241464,
      O: 131.78422574, ODot: -0.00508664
    },
    description:
      'Outermost major planet, discovered mathematically from gravitational perturbations before it was ever seen. Supersonic methane winds whip across its upper cloud decks at over 2,100 km/h.'
  },
  {
    id: 'pluto',
    name: 'Pluto',
    classification: 'Kuiper Belt Dwarf Planet',
    radiusKm: 1188.3,
    oblateness: 0.0,
    massKg: '1.303 × 10²²',
    surfaceGravityMs2: 0.62,
    escapeVelocityKmS: 1.21,
    rotationPeriodHours: -153.29,
    axialTiltDeg: 122.53,
    orbitalPeriodDays: 90_560,
    meanTempK: 44,
    colorHex: '#d4bfa8',
    orbitColor: '#9c8a7c',
    texture: './textures/2k_mercury.jpg',
    tint: [1.06, 0.94, 0.84],
    brdfMode: 1,
    bumpScale: 0.015,
    atmosphere: {
      scale: 1.04,
      rayleighColor: [0.46, 0.72, 1.0],
      mieColor: [0.68, 0.84, 1.0],
      intensity: 0.52,
      density: 0.65,
      sunsetTint: [0.5, 0.68, 0.95]
    },
    j2000: {
      a: 39.48211675, aDot: -0.00031596,
      e: 0.24882730, eDot: 0.00005170,
      I: 17.14001206, IDot: 0.00004818,
      L: 238.92903833, LDot: 145.20780515,
      wBar: 224.06891629, wBarDot: -0.04062942,
      O: 110.30393684, ODot: -0.01183482
    },
    description:
      'Icy Kuiper Belt dwarf planet visited by NASA’s New Horizons in 2015, revealing nitrogen-ice plains (Sputnik Planitia), water-ice mountains, and a tenuous blue hydrocarbon haze.'
  }
];

export const COMET_HALLEY = {
  id: 'halley',
  name: '1P/Halley',
  fullName: 'Comet 1P/Halley',
  classification: 'Short-Period Retrograde Comet',
  radiusKm: 5.5,
  explorerRadius: 0.36,
  massKg: '2.2 × 10¹⁴',
  surfaceGravityMs2: 0.0002,
  escapeVelocityKmS: 0.002,
  orbitalPeriodDays: 27_510, // ~75.32 years
  colorHex: '#7ce8ff',
  orbitColor: '#56cce8',
  // Official JPL small-body elements (perihelion 1986-02-09.45 UTC = JD 2446470.95)
  elements: {
    a: 17.834144,
    e: 0.9671429,
    I: 162.26269,
    omega: 111.33249,
    O: 58.42008,
    tpJd: 2446470.95,
    periodDays: 27510.0
  },
  description:
    'Most famous periodic comet, plunging on a steep 162° retrograde ellipse from beyond Neptune (35.1 AU) to inside Venus’s orbit (0.586 AU) — next perihelion in July 2061.'
};

export const MOONS = [
  {
    id: 'moon',
    name: 'The Moon',
    parent: 'earth',
    classification: 'Natural Satellite',
    radiusKm: 1737.4,
    explorerRadius: 0.46,
    orbitKm: 384_400,
    explorerOrbitRadius: 6.2,
    periodDays: 27.32166,
    inclinationDeg: 5.145,
    phase0Deg: 135,
    texture: './textures/2k_moon.jpg',
    tint: [1.0, 1.0, 1.0],
    brdfMode: 1,
    bumpScale: 0.024,
    surfaceGravityMs2: 1.62,
    escapeVelocityKmS: 2.38,
    description:
      'Earth’s tidally locked companion — stabilizing Earth’s axial obliquity and driving ocean tides. Site of Apollo and the upcoming Artemis lunar south pole missions.'
  },
  {
    id: 'phobos',
    name: 'Phobos',
    parent: 'mars',
    classification: 'Martian Inner Moon',
    radiusKm: 11.27,
    explorerRadius: 0.14,
    orbitKm: 9376,
    explorerOrbitRadius: 2.15,
    periodDays: 0.3189,
    inclinationDeg: 1.09,
    phase0Deg: 40,
    texture: './textures/2k_moon.jpg',
    tint: [0.68, 0.58, 0.52],
    brdfMode: 1,
    bumpScale: 0.03,
    irregularScale: [1.22, 0.88, 1.0],
    surfaceGravityMs2: 0.0057,
    escapeVelocityKmS: 0.0114,
    description: 'Orbits Mars faster than Mars rotates — rising in the west and setting in the east twice every Martian sol.'
  },
  {
    id: 'deimos',
    name: 'Deimos',
    parent: 'mars',
    classification: 'Martian Outer Moon',
    radiusKm: 6.2,
    explorerRadius: 0.1,
    orbitKm: 23_463,
    explorerOrbitRadius: 3.35,
    periodDays: 1.263,
    inclinationDeg: 0.93,
    phase0Deg: 220,
    texture: './textures/2k_moon.jpg',
    tint: [0.74, 0.66, 0.58],
    brdfMode: 1,
    bumpScale: 0.025,
    irregularScale: [1.18, 0.9, 0.96],
    surfaceGravityMs2: 0.003,
    escapeVelocityKmS: 0.0056,
    description: 'Small, smooth outer moon of Mars with a potential origin as a captured carbonaceous asteroid.'
  },
  {
    id: 'io',
    name: 'Io',
    parent: 'jupiter',
    classification: 'Galilean Moon',
    radiusKm: 1821.6,
    explorerRadius: 0.44,
    orbitKm: 421_700,
    explorerOrbitRadius: 7.9,
    periodDays: 1.769,
    inclinationDeg: 0.05,
    phase0Deg: 24,
    texture: './textures/2k_moon.jpg',
    tint: [1.0, 0.88, 0.46],
    brdfMode: 1,
    bumpScale: 0.014,
    castsShadow: true,
    surfaceGravityMs2: 1.796,
    escapeVelocityKmS: 2.558,
    description: 'Most volcanically active body in the Solar System, flexed relentlessly by Laplace orbital resonance with Europa and Ganymede.'
  },
  {
    id: 'europa',
    name: 'Europa',
    parent: 'jupiter',
    classification: 'Galilean Moon',
    radiusKm: 1560.8,
    explorerRadius: 0.39,
    orbitKm: 671_034,
    explorerOrbitRadius: 10.2,
    periodDays: 3.551,
    inclinationDeg: 0.47,
    phase0Deg: 145,
    texture: './textures/2k_moon.jpg',
    tint: [0.92, 0.88, 0.82],
    brdfMode: 0,
    bumpScale: 0.008,
    castsShadow: true,
    surfaceGravityMs2: 1.314,
    escapeVelocityKmS: 2.025,
    description: 'Fractured water-ice crust hiding a global subsurface saltwater ocean — primary astrobiology target of NASA’s Europa Clipper mission.'
  },
  {
    id: 'ganymede',
    name: 'Ganymede',
    parent: 'jupiter',
    classification: 'Galilean Moon',
    radiusKm: 2634.1,
    explorerRadius: 0.56,
    orbitKm: 1_070_412,
    explorerOrbitRadius: 12.9,
    periodDays: 7.155,
    inclinationDeg: 0.2,
    phase0Deg: 260,
    texture: './textures/2k_moon.jpg',
    tint: [0.78, 0.74, 0.68],
    brdfMode: 1,
    bumpScale: 0.016,
    castsShadow: true,
    surfaceGravityMs2: 1.428,
    escapeVelocityKmS: 2.741,
    description: 'Largest moon in the Solar System — larger than Mercury and the only known satellite generating its own intrinsic magnetosphere.'
  },
  {
    id: 'callisto',
    name: 'Callisto',
    parent: 'jupiter',
    classification: 'Galilean Moon',
    radiusKm: 2410.3,
    explorerRadius: 0.5,
    orbitKm: 1_882_709,
    explorerOrbitRadius: 16.0,
    periodDays: 16.689,
    inclinationDeg: 0.19,
    phase0Deg: 35,
    texture: './textures/2k_moon.jpg',
    tint: [0.58, 0.54, 0.5],
    brdfMode: 1,
    bumpScale: 0.02,
    castsShadow: true,
    surfaceGravityMs2: 1.235,
    escapeVelocityKmS: 2.44,
    description: 'Ancient, heavily cratered icy world sitting safely outside Jupiter’s harshest radiation belts.'
  },
  {
    id: 'enceladus',
    name: 'Enceladus',
    parent: 'saturn',
    classification: 'Saturnian Cryovolcanic Moon',
    radiusKm: 252.1,
    explorerRadius: 0.24,
    orbitKm: 237_948,
    explorerOrbitRadius: 12.2,
    periodDays: 1.37,
    inclinationDeg: 0.02,
    phase0Deg: 95,
    texture: './textures/2k_moon.jpg',
    tint: [0.96, 0.98, 1.0],
    brdfMode: 0,
    bumpScale: 0.01,
    surfaceGravityMs2: 0.113,
    escapeVelocityKmS: 0.239,
    description: 'Reflects nearly 100% of incident sunlight and vents hydrothermal water-ice plumes directly into Saturn’s E-ring.'
  },
  {
    id: 'titan',
    name: 'Titan',
    parent: 'saturn',
    classification: 'Saturnian Moon',
    radiusKm: 2574.7,
    explorerRadius: 0.56,
    orbitKm: 1_221_870,
    explorerOrbitRadius: 15.8,
    periodDays: 15.945,
    inclinationDeg: 0.35,
    phase0Deg: 215,
    texture: './textures/2k_venus_atmosphere.jpg',
    tint: [0.92, 0.66, 0.32],
    brdfMode: 0,
    bumpScale: 0.004,
    atmosphere: {
      scale: 1.08,
      rayleighColor: [0.95, 0.58, 0.22],
      mieColor: [1.0, 0.78, 0.44],
      intensity: 1.15,
      density: 1.2,
      sunsetTint: [1.0, 0.46, 0.14]
    },
    surfaceGravityMs2: 1.352,
    escapeVelocityKmS: 2.639,
    description: 'The only moon with a dense nitrogen atmosphere (1.45 bar) and standing seas of liquid methane and ethane. Destination of NASA’s Dragonfly rotorcraft.'
  },
  {
    id: 'titania',
    name: 'Titania',
    parent: 'uranus',
    classification: 'Uranian Moon',
    radiusKm: 788.4,
    explorerRadius: 0.3,
    orbitKm: 435_910,
    explorerOrbitRadius: 6.4,
    periodDays: 8.706,
    inclinationDeg: 0.34,
    phase0Deg: 60,
    texture: './textures/2k_moon.jpg',
    tint: [0.8, 0.84, 0.86],
    brdfMode: 1,
    bumpScale: 0.018,
    surfaceGravityMs2: 0.379,
    escapeVelocityKmS: 0.773,
    description: 'Largest moon of Uranus, orbiting inside Uranus’s dramatic 97.8°-tilted equatorial plane.'
  },
  {
    id: 'triton',
    name: 'Triton',
    parent: 'neptune',
    classification: 'Retrograde Kuiper Capture',
    radiusKm: 1353.4,
    explorerRadius: 0.36,
    orbitKm: 354_759,
    explorerOrbitRadius: 5.8,
    periodDays: -5.877, // retrograde
    inclinationDeg: 156.8,
    phase0Deg: 190,
    texture: './textures/2k_moon.jpg',
    tint: [0.88, 0.84, 0.82],
    brdfMode: 1,
    bumpScale: 0.015,
    surfaceGravityMs2: 0.779,
    escapeVelocityKmS: 1.455,
    description: 'Orbits Neptune backwards in an inclined retrograde path — strong evidence it is a captured Kuiper Belt dwarf planet with active nitrogen geysers.'
  },
  {
    id: 'charon',
    name: 'Charon',
    parent: 'pluto',
    classification: 'Binary Dwarf Companion',
    radiusKm: 606.0,
    explorerRadius: 0.28,
    orbitKm: 19_591,
    explorerOrbitRadius: 2.3,
    periodDays: 6.387,
    inclinationDeg: 0.08,
    phase0Deg: 110,
    texture: './textures/2k_moon.jpg',
    tint: [0.76, 0.72, 0.70],
    brdfMode: 1,
    bumpScale: 0.02,
    surfaceGravityMs2: 0.288,
    escapeVelocityKmS: 0.59,
    description: 'Half the diameter of Pluto — mutually tidally locked so both worlds forever show the exact same face to one another across their shared barycenter.'
  }
];

export const MISSIONS = [
  {
    id: 'iss',
    name: 'ISS',
    fullName: 'International Space Station',
    agency: 'NASA / Roscosmos / ESA / JAXA / CSA',
    regime: 'Low Earth Orbit (420 km · 51.6°)',
    orbitalVelocityKmS: 7.66,
    parent: 'earth',
    launchYear: 1998,
    description:
      'Humanity’s continuously inhabited orbital laboratory, completing 15.5 orbits around Earth every 24 hours at 7.66 km/s.'
  },
  {
    id: 'hubble',
    name: 'Hubble',
    fullName: 'Hubble Space Telescope',
    agency: 'NASA / ESA',
    regime: 'Low Earth Orbit (535 km · 28.5°)',
    orbitalVelocityKmS: 7.59,
    parent: 'earth',
    launchYear: 1990,
    description:
      '2.4-meter optical space observatory orbiting above Earth’s atmosphere for over 35 years, having captured more than 1.6 million deep-field observations.'
  },
  {
    id: 'jwst',
    name: 'JWST',
    fullName: 'James Webb Space Telescope',
    agency: 'NASA / ESA / CSA',
    regime: 'Sun–Earth L2 Halo Orbit (~1.5M km)',
    orbitalVelocityKmS: 29.8,
    parent: 'earth',
    launchYear: 2021,
    description:
      '6.5-meter gold-coated beryllium infrared observatory stationed radially beyond Earth at Lagrange point L2 behind a 5-layer Kapton sunshield.'
  },
  {
    id: 'parker',
    name: 'Parker Probe',
    fullName: 'Parker Solar Probe',
    agency: 'NASA / JHUAPL',
    regime: 'Heliocentric Perihelion Dive (e = 0.89)',
    orbitalVelocityKmS: 191.7,
    parent: 'sun',
    launchYear: 2018,
    description:
      'Fastest human-made object in history (~690,000 km/h at perihelion), flying directly through the Sun’s outer corona behind an 11.4 cm carbon-composite heat shield.'
  },
  {
    id: 'voyager1',
    name: 'Voyager 1',
    fullName: 'Voyager 1 Interstellar Probe',
    agency: 'NASA / JPL',
    regime: 'Hyperbolic Interstellar Escape (>165 AU)',
    orbitalVelocityKmS: 16.9,
    parent: 'sun',
    launchYear: 1977,
    description:
      'Farthest spacecraft from Earth, traveling north of the ecliptic plane at ~3.5 AU/year in interstellar space beyond the heliopause.'
  }
];
