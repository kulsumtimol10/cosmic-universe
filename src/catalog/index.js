import { SOLAR_BODIES, SOL_ORIGIN } from './solarSystem.js';
import { NEBULA_CATALOG } from './nebulae.js';
import { GALAXY_CATALOG, OVERVIEW_TARGETS } from './galaxies.js';

export { SOLAR_BODIES, SOL_ORIGIN, NEBULA_CATALOG, GALAXY_CATALOG, OVERVIEW_TARGETS };

export const ALL_DESTINATIONS = new Map();
for (const o of OVERVIEW_TARGETS) ALL_DESTINATIONS.set(o.id, o);
for (const b of SOLAR_BODIES) ALL_DESTINATIONS.set(b.id, b);
for (const n of NEBULA_CATALOG) ALL_DESTINATIONS.set(n.id, n);
for (const g of GALAXY_CATALOG) ALL_DESTINATIONS.set(g.id, g);

export const ATLAS_GROUPS = {
  solar: ['solar-system', 'sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'comet'],
  nebulae: ['orion-nebula', 'pillars', 'carina', 'crab', 'helix'],
  milkyway: ['milky-way', 'sgr-a', 'solar-system', 'lmc', 'smc'],
  universe: ['cosmic-web', 'andromeda', 'whirlpool', 'sombrero', 'triangulum', 'centaurus-a', 'hoag', 'milky-way']
};

export const LABEL_IDS = [
  'sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'io', 'europa', 'ganymede', 'callisto',
  'saturn', 'titan', 'enceladus', 'uranus', 'neptune', 'triton', 'pluto', 'charon', 'comet',
  'solar-system', 'orion-nebula', 'pillars', 'carina', 'crab', 'helix',
  'sgr-a', 'milky-way', 'lmc', 'smc', 'andromeda', 'triangulum', 'whirlpool', 'sombrero', 'centaurus-a', 'hoag'
];

export const TOUR_STOPS = [
  { id: 'earth', dist: 3.9, yaw: 0.7, pitch: 0.22, dur: 9, title: 'Pale Blue Dot — Earth', sub: 'Liquid oceans, shifting clouds, glowing night cities & polar aurora.' },
  { id: 'saturn', dist: 12.2, yaw: 1.25, pitch: 0.44, dur: 9, title: 'Saturn & The Cassini Division', sub: 'Icy ringlets casting dynamic shadow bands across golden cloud tops.' },
  { id: 'jupiter', dist: 11.4, yaw: 0.4, pitch: 0.15, dur: 8, title: 'Jupiter & The Great Red Spot', sub: 'Supersonic zonal storm bands orbited by the four Galilean moons.' },
  { id: 'sun', dist: 19.5, yaw: 0.8, pitch: 0.2, dur: 8, title: 'The Sun — Living Nuclear Furnace', sub: 'Boiling plasma convection cells, dark sunspots & volumetric corona.' },
  { id: 'orion-nebula', dist: 210, yaw: 0.5, pitch: 0.18, dur: 9, title: 'Orion Nebula (M42)', sub: 'A luminous stellar nursery forging hundreds of newborn suns.' },
  { id: 'sgr-a', dist: 58, yaw: 0.35, pitch: 0.24, dur: 11, title: 'Sagittarius A* — Supermassive Black Hole', sub: 'Schwarzschild light bending warping the accretion disk over the event horizon.' },
  { id: 'milky-way', dist: 4200, yaw: 0.55, pitch: 0.52, dur: 10, title: 'The Milky Way Galaxy', sub: 'Four sweeping barred spiral arms housing up to 400 billion stars.' },
  { id: 'andromeda', dist: 5400, yaw: 0.25, pitch: 0.46, dur: 10, title: 'Andromeda Galaxy (M31)', sub: 'A trillion-star giant approaching us at 110 km/s across intergalactic space.' },
  { id: 'sombrero', dist: 3900, yaw: 0.15, pitch: 0.14, dur: 9, title: 'Sombrero Galaxy (M104)', sub: 'A blazing golden halo bisected by a razor-sharp dark equatorial dust ring.' },
  { id: 'centaurus-a', dist: 4400, yaw: 0.42, pitch: 0.16, dur: 9, title: 'Centaurus A — Active Radio Galaxy', sub: 'Twin relativistic plasma jets erupting from a 55-million-solar-mass black hole.' },
  { id: 'cosmic-web', dist: 22500, yaw: 0.72, pitch: 0.32, dur: 11, title: 'The Observable Universe', sub: 'Galaxies suspended along glowing cosmic-web filaments across deep space.' }
];
