import * as THREE from 'three';
import { DEG_TO_RAD, OBLIQUITY_J2000_DEG } from '../astrodynamics/constants.js';

/**
 * Authentic J2000 IAU Constellation stick-figures using exact Equatorial (RA deg, Dec deg)
 * coordinates of real bright stars, rotated into J2000 Ecliptic space to align 1:1
 * with the Yale Bright Star Catalog (BSC5) rendered by StarSky.
 */
const CONSTELLATIONS = [
  {
    name: 'Orion',
    stars: [
      [88.793, 7.407],   // 0 Betelgeuse
      [81.283, 6.350],   // 1 Bellatrix
      [83.002, -0.299],  // 2 Mintaka
      [84.053, -1.202],  // 3 Alnilam
      [85.190, -1.943],  // 4 Alnitak
      [86.939, -9.670],  // 5 Saiph
      [78.634, -8.202],  // 6 Rigel
      [83.784, 9.934]    // 7 Meissa
    ],
    edges: [[0, 7], [7, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [5, 6]]
  },
  {
    name: 'Ursa Major',
    stars: [
      [165.932, 61.751], // 0 Dubhe
      [165.460, 56.382], // 1 Merak
      [178.458, 53.695], // 2 Phecda
      [183.857, 57.033], // 3 Megrez
      [193.507, 55.960], // 4 Alioth
      [200.981, 54.925], // 5 Mizar
      [206.885, 49.313]  // 6 Alkaid
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]]
  },
  {
    name: 'Cassiopeia',
    stars: [
      [2.295, 59.150],   // 0 Caph
      [10.127, 56.537],  // 1 Schedar
      [14.177, 60.717],  // 2 Gamma Cas
      [21.454, 60.235],  // 3 Ruchbah
      [28.599, 63.670]   // 4 Segin
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]]
  },
  {
    name: 'Scorpius',
    stars: [
      [241.359, -19.805], // 0 Acrab
      [240.083, -22.622], // 1 Dschubba
      [247.352, -26.432], // 2 Antares
      [252.541, -34.293], // 3 Epsilon Sco
      [258.038, -43.239], // 4 Eta Sco
      [263.402, -37.104], // 5 Shaula
      [264.330, -42.998]  // 6 Sargas
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 6], [6, 5]]
  },
  {
    name: 'Cygnus',
    stars: [
      [310.358, 45.280], // 0 Deneb
      [305.557, 40.257], // 1 Sadr
      [292.680, 27.960], // 2 Albireo
      [296.244, 45.131], // 3 Fawaris
      [311.553, 33.970]  // 4 Gienah
    ],
    edges: [[0, 1], [1, 2], [3, 1], [1, 4]]
  },
  {
    name: 'Crux',
    stars: [
      [186.650, -63.099], // 0 Acrux
      [187.791, -57.113], // 1 Gacrux
      [191.930, -59.689], // 2 Mimosa
      [183.786, -58.749]  // 3 Imai
    ],
    edges: [[0, 1], [2, 3]]
  },
  {
    name: 'Canis Major',
    stars: [
      [101.287, -16.716], // 0 Sirius
      [95.675, -17.956],  // 1 Mirzam
      [104.656, -28.972], // 2 Adhara
      [107.098, -26.393], // 3 Wezen
      [111.024, -29.303]  // 4 Aludra
    ],
    edges: [[1, 0], [0, 3], [3, 2], [3, 4]]
  },
  {
    name: 'Leo',
    stars: [
      [152.093, 11.967], // 0 Regulus
      [154.993, 19.841], // 1 Algieba
      [154.173, 23.417], // 2 Adhafera
      [146.463, 23.774], // 3 Rasalas
      [168.527, 20.524], // 4 Zosma
      [177.265, 14.572], // 5 Denebola
      [168.560, 15.430]  // 6 Chertan
    ],
    edges: [[3, 2], [2, 1], [1, 0], [0, 6], [6, 5], [5, 4], [4, 1]]
  },
  {
    name: 'Gemini',
    stars: [
      [113.649, 31.888], // 0 Castor
      [116.329, 28.026], // 1 Pollux
      [99.428, 16.399],  // 2 Alhena
      [95.740, 22.514],  // 3 Tejat
      [106.027, 20.570]  // 4 Mekbuda
    ],
    edges: [[0, 1], [0, 3], [1, 4], [4, 2]]
  },
  {
    name: 'Taurus',
    stars: [
      [68.980, 16.509],  // 0 Aldebaran
      [67.154, 15.962],  // 1 Ain / Hyades
      [64.948, 15.628],  // 2 Gamma Tau
      [81.573, 28.607],  // 3 Elnath
      [84.411, 21.143]   // 4 Zeta Tau
    ],
    edges: [[3, 1], [1, 2], [2, 0], [0, 4]]
  },
  {
    name: 'Lyra',
    stars: [
      [279.235, 38.784], // 0 Vega
      [282.520, 33.363], // 1 Sheliak
      [284.736, 32.690], // 2 Sulafat
      [283.626, 36.899], // 3 Delta2 Lyr
      [281.193, 37.605]  // 4 Zeta Lyr
    ],
    edges: [[0, 4], [4, 1], [1, 2], [2, 3], [3, 4]]
  },
  {
    name: 'Pegasus',
    stars: [
      [346.190, 15.205], // 0 Markab
      [345.944, 28.083], // 1 Scheat
      [2.097, 29.091],   // 2 Alpheratz
      [3.309, 15.184]    // 3 Algenib
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0]]
  }
];

function raDecToThreeEcliptic(raDeg, decDeg, radius = 395_000) {
  const ra = raDeg * DEG_TO_RAD;
  const dec = decDeg * DEG_TO_RAD;
  const eps = OBLIQUITY_J2000_DEG * DEG_TO_RAD;

  const cosDec = Math.cos(dec);
  const xEq = cosDec * Math.cos(ra);
  const yEq = cosDec * Math.sin(ra);
  const zEq = Math.sin(dec);

  const xEcl = xEq;
  const yEcl = yEq * Math.cos(eps) + zEq * Math.sin(eps);
  const zEcl = -yEq * Math.sin(eps) + zEq * Math.cos(eps);

  return new THREE.Vector3(xEcl * radius, zEcl * radius, -yEcl * radius);
}

export class ConstellationOverlay {
  constructor(scene) {
    this.visible = false;
    this.group = new THREE.Group();
    this.group.name = 'IAUConstellations';
    this.group.visible = false;

    const vertices = [];
    for (const c of CONSTELLATIONS) {
      const pts = c.stars.map(([ra, dec]) => raDecToThreeEcliptic(ra, dec));
      for (const [a, b] of c.edges) {
        vertices.push(pts[a], pts[b]);
      }
    }

    const geom = new THREE.BufferGeometry().setFromPoints(vertices);
    const mat = new THREE.LineBasicMaterial({
      color: 0x5696e8,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      depthTest: true
    });

    this.lines = new THREE.LineSegments(geom, mat);
    this.lines.renderOrder = -92;
    this.lines.frustumCulled = false;
    this.group.add(this.lines);
    scene.add(this.group);
  }

  setVisible(visible) {
    this.visible = visible;
    this.group.visible = visible;
  }

  update(camera) {
    if (!this.visible) return;
    this.group.position.copy(camera.position);
  }
}
