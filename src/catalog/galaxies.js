import { SOL_ORIGIN } from './solarSystem.js';

export const GALAXY_CATALOG = [
  {
    id: 'sgr-a', name: 'Sagittarius A*', category: 'milkyway', realm: 'Milky Way Galactic Core',
    type: 'Supermassive Black Hole', color: '#ff8c3a',
    pos: [0.0, 0.0, 0.0],
    radius: 36, minDist: 28, defaultDist: 62, defaultYaw: 0.35, defaultPitch: 0.24, isBlackHole: true,
    desc: 'The 4.3-million-solar-mass supermassive black hole anchoring the heart of the Milky Way. Extreme spacetime curvature bends light from behind the accretion disk over the event horizon, forging a blazing Einstein photon ring and relativistic Doppler beaming.',
    stats: [['Mass', '4.3 Million M☉'], ['Distance', '26,670 ly'], ['Horizon Radius', '12 Million km'], ['Lensing', 'Schwarzschild GR']],
    children: ['milky-way', 'solar-system']
  },
  {
    id: 'milky-way', name: 'Milky Way Galaxy', category: 'milkyway', realm: 'Local Group',
    type: 'Barred Spiral Galaxy (SBbc)', color: '#93c5fd',
    pos: [0.0, 0.0, 0.0],
    radius: 2650, minDist: 160, defaultDist: 4400, defaultYaw: 0.55, defaultPitch: 0.52,
    tiltX: 0.14, tiltZ: -0.08, spinRate: 0.0022,
    galaxyStyle: 'milkyway', starCount: 54000, cloudCount: 4400, dustCount: 1500,
    desc: 'Our home galaxy — a majestic barred spiral spanning 105,700 light-years with 100 to 400 billion stars. Our Solar System orbits inside the Orion Spur roughly halfway from the glowing golden galactic bar.',
    stats: [['Diameter', '105,700 ly'], ['Stars', '100–400 Billion'], ['Mass', '1.15 Trillion M☉'], ['Sun Orbit', '230 Million yrs']],
    children: ['solar-system', 'sgr-a', 'orion-nebula', 'pillars', 'lmc', 'smc']
  },
  {
    id: 'lmc', name: 'Large Magellanic Cloud', category: 'milkyway', realm: 'Milky Way Satellite',
    type: 'Irregular Dwarf Spiral', color: '#a5b4fc',
    pos: [-2150.0, -1720.0, 2280.0],
    radius: 720, minDist: 260, defaultDist: 1450,
    tiltX: 0.65, tiltZ: 0.42, spinRate: 0.003,
    galaxyStyle: 'irregular', starCount: 7500, cloudCount: 700, dustCount: 180,
    desc: 'The brightest satellite galaxy orbiting the Milky Way, rich with blazing ionized gas clouds including the super-luminous Tarantula Nebula.',
    stats: [['Distance', '163,000 ly'], ['Diameter', '32,200 ly'], ['Stars', '~20 Billion'], ['Nursery', 'Tarantula Nebula']]
  },
  {
    id: 'smc', name: 'Small Magellanic Cloud', category: 'milkyway', realm: 'Milky Way Satellite',
    type: 'Dwarf Irregular Galaxy', color: '#c4b5fd',
    pos: [-1180.0, -2180.0, 2820.0],
    radius: 440, minDist: 200, defaultDist: 980,
    tiltX: -0.5, tiltZ: 0.8, spinRate: 0.0035,
    galaxyStyle: 'irregular-small', starCount: 4200, cloudCount: 420, dustCount: 90,
    desc: 'A companion dwarf galaxy tidally stretched by gravitational interactions with both the Milky Way and the Large Magellanic Cloud.',
    stats: [['Distance', '200,000 ly'], ['Diameter', '18,900 ly'], ['Stars', '~3 Billion'], ['Bridge', 'Magellanic Stream']]
  },
  {
    id: 'andromeda', name: 'Andromeda Galaxy (M31)', category: 'universe', realm: 'Local Group',
    type: 'Grand Spiral Galaxy (SA(s)b)', color: '#7dd3fc',
    pos: [7600.0, 2550.0, -5800.0],
    radius: 3650, minDist: 420, defaultDist: 6200, defaultYaw: 0.25, defaultPitch: 0.46,
    tiltX: 0.48, tiltZ: -0.32, spinRate: -0.0018,
    galaxyStyle: 'andromeda', starCount: 38000, cloudCount: 2800, dustCount: 1300,
    desc: 'The largest galaxy of our Local Group — containing an estimated one trillion stars. Racing toward the Milky Way at 110 km/s, the two giants will merge in 4.5 billion years to forge a colossal elliptical galaxy.',
    stats: [['Distance', '2.54 Million ly'], ['Diameter', '220,000 ly'], ['Stars', '~1 Trillion'], ['Approach', '110 km/s']],
    children: ['triangulum', 'milky-way']
  },
  {
    id: 'triangulum', name: 'Triangulum Galaxy (M33)', category: 'universe', realm: 'Local Group',
    type: 'Unbarred Spiral Galaxy (SA(s)cd)', color: '#60a5fa',
    pos: [10400.0, 1280.0, -3500.0],
    radius: 1520, minDist: 280, defaultDist: 2850, defaultYaw: 0.2, defaultPitch: 0.72,
    tiltX: 0.36, tiltZ: -0.28, spinRate: 0.0028,
    galaxyStyle: 'triangulum', starCount: 12000, cloudCount: 1000, dustCount: 320,
    desc: 'The third-largest member of the Local Group — a loosely wound, star-rich spiral ablaze with intense blue star-forming clouds and giant H-II region NGC 604.',
    stats: [['Distance', '2.73 Million ly'], ['Diameter', '61,100 ly'], ['Stars', '~40 Billion'], ['Type', 'Face-on Spiral']]
  },
  {
    id: 'whirlpool', name: 'Whirlpool Galaxy (M51)', category: 'universe', realm: 'Canes Venatici Group',
    type: 'Grand-Design Interacting Spiral', color: '#f472b6',
    pos: [-8200.0, 3650.0, -5400.0],
    radius: 2150, minDist: 340, defaultDist: 3950, defaultYaw: 0.25, defaultPitch: 0.85,
    tiltX: 0.22, tiltZ: -0.18, spinRate: 0.0025,
    galaxyStyle: 'whirlpool', starCount: 20000, cloudCount: 1600, dustCount: 700,
    desc: 'The textbook grand-design spiral galaxy. Gravitational tugs from its smaller golden companion galaxy NGC 5195 compress gas along two sweeping arms, igniting blazing pink star-forming nurseries.',
    stats: [['Distance', '31 Million ly'], ['Diameter', '76,900 ly'], ['Companion', 'NGC 5195'], ['Arms', '2 Grand Spirals']]
  },
  {
    id: 'sombrero', name: 'Sombrero Galaxy (M104)', category: 'universe', realm: 'Virgo II Groups',
    type: 'Edge-On Spiral & Brilliant Halo', color: '#fcd34d',
    pos: [-7400.0, -2450.0, 6900.0],
    radius: 2350, minDist: 340, defaultDist: 4250, defaultYaw: 0.15, defaultPitch: 0.14,
    tiltX: 0.06, tiltZ: -0.10, spinRate: 0.002,
    galaxyStyle: 'sombrero', starCount: 18500, cloudCount: 1400, dustCount: 1350,
    desc: 'Renowned for its luminous golden bulge, swarm of 2,000 globular clusters, and razor-sharp dark equatorial dust ring silhouetted cleanly across its glowing heart.',
    stats: [['Distance', '31.1 Million ly'], ['Diameter', '50,000 ly'], ['Core BH', '1 Billion M☉'], ['Globulars', '~2,000']]
  },
  {
    id: 'centaurus-a', name: 'Centaurus A (NGC 5128)', category: 'universe', realm: 'Centaurus A Group',
    type: 'Active Radio Galaxy & Relativistic Jets', color: '#a78bfa',
    pos: [6400.0, -4850.0, 7600.0],
    radius: 2100, minDist: 360, defaultDist: 4600, defaultYaw: 0.42, defaultPitch: 0.16,
    tiltX: 0.35, tiltZ: 0.56, spinRate: 0.0015,
    galaxyStyle: 'centaurus', starCount: 15500, cloudCount: 1200, dustCount: 950,
    desc: 'The dramatic aftermath of a collision between a giant elliptical and a spiral galaxy — bisected by a warped lane of dark dust while its central black hole blasts twin relativistic plasma jets across intergalactic space.',
    stats: [['Distance', '12 Million ly'], ['Core BH', '55 Million M☉'], ['Jet Span', '13,000+ ly'], ['Emission', 'Radio & X-Ray']]
  },
  {
    id: 'hoag', name: "Hoag's Object", category: 'universe', realm: 'Serpens Deep Field',
    type: 'Ring Galaxy', color: '#38bdf8',
    pos: [1650.0, 7200.0, 8200.0],
    radius: 1750, minDist: 310, defaultDist: 3450, defaultYaw: 0.2, defaultPitch: 0.85,
    tiltX: 0.25, tiltZ: 0.18, spinRate: 0.0022,
    galaxyStyle: 'hoag', starCount: 11500, cloudCount: 850, dustCount: 120,
    desc: 'One of the rarest and most mysterious structures in the universe: a nearly symmetrical detached sapphire ring of young hot stars encircling an ancient golden spheroidal core.',
    stats: [['Distance', '612 Million ly'], ['Diameter', '121,000 ly'], ['Core Age', '~10 Billion yrs'], ['Ring', 'Young OB Stars']]
  }
];

export const OVERVIEW_TARGETS = [
  {
    id: 'solar-system', name: 'Solar System', category: 'solar', realm: 'Milky Way · Orion Spur',
    type: 'Planetary System', color: '#fbbf24',
    pos: SOL_ORIGIN.slice(), minDist: 28, defaultDist: 162, defaultYaw: 0.58, defaultPitch: 0.44,
    desc: 'Our entire planetary neighborhood nestled inside the Orion Spur of the Milky Way — featuring the Sun, all 8 major planets, Pluto, major moons, the main Asteroid Belt, and Halley\'s Comet.',
    stats: [['Location', 'Orion Spur'], ['Galactic Radius', '26,670 ly'], ['Planets', '8 + Dwarfs'], ['Age', '4.6 Billion yrs']],
    children: ['sun', 'earth', 'jupiter', 'saturn', 'neptune', 'comet', 'milky-way']
  },
  {
    id: 'cosmic-web', name: 'Observable Universe', category: 'universe', realm: 'Intergalactic Scale',
    type: 'Cosmic Web & Superclusters', color: '#c084fc',
    pos: [1200.0, 700.0, 900.0], minDist: 4500, defaultDist: 23500, defaultYaw: 0.72, defaultPitch: 0.32,
    desc: 'Zoomed out to the grandest scale of existence: billions of galaxies arranged along vast glowing filaments of dark matter and intergalactic gas surrounding immense cosmic voids.',
    stats: [['Observable Span', '93 Billion ly'], ['Galaxies', '~2 Trillion'], ['Dark Energy', '68.3%'], ['Dark Matter', '26.8%']],
    children: ['milky-way', 'andromeda', 'whirlpool', 'sombrero', 'centaurus-a', 'hoag']
  }
];
