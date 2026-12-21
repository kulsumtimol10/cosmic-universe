import { SOL_ORIGIN } from './solarSystem.js';

export const NEBULA_CATALOG = [
  {
    id: 'orion-nebula', name: 'Orion Nebula (M42)', category: 'nebulae', realm: 'Local Interstellar',
    type: 'Diffuse Emission Nebula', color: '#f472b6',
    pos: [SOL_ORIGIN[0] + 540, SOL_ORIGIN[1] - 115, SOL_ORIGIN[2] + 480],
    radius: 108, minDist: 55, defaultDist: 205, style: 'orion',
    desc: 'The closest massive star-forming nursery to Earth (1,344 light-years away). Ultraviolet radiation from the young Trapezium star cluster ignites glowing turquoise oxygen and rose-crimson hydrogen clouds.',
    stats: [['Distance', '1,344 ly'], ['Span', '24 light-years'], ['New Stars', '700+ forming'], ['Constellation', 'Orion']]
  },
  {
    id: 'pillars', name: 'Pillars of Creation (M16)', category: 'nebulae', realm: 'Sagittarius Arm',
    type: 'Star-Forming Elephant Trunks', color: '#fbbf24',
    pos: [SOL_ORIGIN[0] - 580, SOL_ORIGIN[1] + 150, SOL_ORIGIN[2] + 620],
    radius: 118, minDist: 60, defaultDist: 230, style: 'pillars',
    desc: 'Towering columns of cool interstellar gas and golden dust inside the Eagle Nebula, sculpted by fierce stellar winds while incubating embryonic stars inside their glowing tips.',
    stats: [['Distance', '6,500 ly'], ['Pillar Height', '4–5 ly'], ['Parent Cloud', 'Eagle Nebula'], ['Constellation', 'Serpens']]
  },
  {
    id: 'carina', name: 'Carina Nebula (NGC 3372)', category: 'nebulae', realm: 'Carina–Sagittarius Arm',
    type: 'Giant H-II Complex', color: '#fb923c',
    pos: [SOL_ORIGIN[0] - 720, SOL_ORIGIN[1] - 165, SOL_ORIGIN[2] - 460],
    radius: 138, minDist: 70, defaultDist: 265, style: 'carina',
    desc: 'One of the largest and brightest nebulae in our galaxy — home to hypergiant star Eta Carinae and sweeping cosmic cliffs of fiery amber dust illuminated against electric sapphire gas.',
    stats: [['Distance', '8,500 ly'], ['Span', '300 light-years'], ['Hypergiant', 'Eta Carinae'], ['Mass', '900,000 M☉']]
  },
  {
    id: 'crab', name: 'Crab Nebula (M1)', category: 'nebulae', realm: 'Perseus Arm',
    type: 'Supernova Remnant & Pulsar', color: '#38bdf8',
    pos: [SOL_ORIGIN[0] + 680, SOL_ORIGIN[1] + 185, SOL_ORIGIN[2] - 520],
    radius: 94, minDist: 48, defaultDist: 185, style: 'crab',
    desc: 'The expanding, tangled wreckage of a supernova recorded by astronomers in 1054 AD. At its core spins a city-sized neutron star pulsar rotating 30 times every second, bathing the nebula in cyan synchrotron radiation.',
    stats: [['Distance', '6,500 ly'], ['Supernova', '1054 AD'], ['Expansion', '1,500 km/s'], ['Core', '30 Hz Pulsar']]
  },
  {
    id: 'helix', name: 'Helix Nebula (NGC 7293)', category: 'nebulae', realm: 'Local Bubble',
    type: 'Planetary Nebula', color: '#22d3ee',
    pos: [SOL_ORIGIN[0] + 490, SOL_ORIGIN[1] - 280, SOL_ORIGIN[2] - 440],
    radius: 82, minDist: 45, defaultDist: 165, style: 'helix',
    desc: 'Nicknamed the "Eye of God" — glowing concentric shells of turquoise oxygen and crimson hydrogen shed by a dying Sun-like star, offering a preview of our own Solar System\'s fate 5 billion years from now.',
    stats: [['Distance', '655 ly'], ['Diameter', '5.7 ly'], ['Core Star', 'White Dwarf'], ['Age', '~10,600 yrs']]
  }
];
