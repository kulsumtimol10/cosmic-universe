import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TEX_DIR = path.join(ROOT, 'public', 'textures');
const DATA_DIR = path.join(ROOT, 'public', 'data');

const TEXTURES = [
  {
    file: '2k_sun.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_sun.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/c/cb/Solarsystemscope_texture_2k_sun.jpg'
    ]
  },
  {
    file: '2k_mercury.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_mercury.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/9/92/Solarsystemscope_texture_2k_mercury.jpg'
    ]
  },
  {
    file: '2k_venus_surface.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_venus_surface.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/1/19/Solarsystemscope_texture_2k_venus_surface.jpg'
    ]
  },
  {
    file: '2k_venus_atmosphere.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/b/b9/Solarsystemscope_texture_2k_venus_atmosphere.jpg'
    ]
  },
  {
    file: '2k_earth_daymap.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_earth_daymap.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/c/c3/Solarsystemscope_texture_2k_earth_daymap.jpg'
    ]
  },
  {
    file: '2k_earth_nightmap.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/b/ba/Solarsystemscope_texture_2k_earth_nightmap.jpg'
    ]
  },
  {
    file: '2k_earth_clouds.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/e/ed/Solarsystemscope_texture_2k_earth_clouds.jpg'
    ]
  },
  {
    file: 'earth_normal_2048.jpg',
    type: 'jpg',
    urls: [
      'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_normal_2048.jpg',
      'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_normal_2048.jpg'
    ]
  },
  {
    file: 'earth_specular_2048.jpg',
    type: 'jpg',
    urls: [
      'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_specular_2048.jpg',
      'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_specular_2048.jpg'
    ]
  },
  {
    file: '2k_moon.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_moon.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Solarsystemscope_texture_2k_moon.jpg'
    ]
  },
  {
    file: '2k_mars.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_mars.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/4/46/Solarsystemscope_texture_2k_mars.jpg'
    ]
  },
  {
    file: '2k_jupiter.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_jupiter.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/b/be/Solarsystemscope_texture_2k_jupiter.jpg'
    ]
  },
  {
    file: '2k_saturn.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_saturn.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/e/ea/Solarsystemscope_texture_2k_saturn.jpg'
    ]
  },
  {
    file: '2k_saturn_ring_alpha.png',
    type: 'png',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_saturn_ring_alpha.png',
      'https://upload.wikimedia.org/wikipedia/commons/8/85/Solarsystemscope_texture_2k_saturn_ring_alpha.png'
    ]
  },
  {
    file: '2k_uranus.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_uranus.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/9/95/Solarsystemscope_texture_2k_uranus.jpg'
    ]
  },
  {
    file: '2k_neptune.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_neptune.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/1/1e/Solarsystemscope_texture_2k_neptune.jpg'
    ]
  },
  {
    file: '2k_stars_milky_way.jpg',
    type: 'jpg',
    urls: [
      'https://www.solarsystemscope.com/textures/download/2k_stars_milky_way.jpg',
      'https://upload.wikimedia.org/wikipedia/commons/8/80/Solarsystemscope_texture_2k_stars_milky_way.jpg'
    ]
  }
];

const STAR_CATALOG_URLS = [
  'https://raw.githubusercontent.com/brettonw/YaleBrightStarCatalog/master/bsc5-short.json',
  'https://raw.githubusercontent.com/frostoven/BSC5P-JSON-XYZ/main/catalogs/bsc5p_min.json'
];

function isValidImage(buf, type) {
  if (!buf || buf.length < 4096) return false;
  if (type === 'jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (type === 'png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  return false;
}

async function fetchWithMirrors(urls, validate) {
  const errors = [];
  for (const url of urls) {
    try {
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'COSMOS-SolarSystem-AssetFetcher/2.0 (https://github.com/kulsumtimol10/cosmic-universe)'
        },
        redirect: 'follow'
      });
      if (!res.ok) {
        errors.push(`${url} -> HTTP ${res.status}`);
        continue;
      }
      const arr = new Uint8Array(await res.arrayBuffer());
      if (!validate(arr)) {
        errors.push(`${url} -> validation failed (${arr.length} bytes)`);
        continue;
      }
      return { buf: arr, url };
    } catch (err) {
      errors.push(`${url} -> ${err.message}`);
    }
  }
  throw new Error(`All mirrors failed:\n  ${errors.join('\n  ')}`);
}

function parseRaDeg(entry) {
  if (typeof entry.ra === 'number') return entry.ra;
  if (typeof entry.RA === 'string') {
    const m = entry.RA.match(/(\d+)h\s*(\d+)m\s*([\d.]+)s/i);
    if (m) return (Number(m[1]) + Number(m[2]) / 60 + Number(m[3]) / 3600) * 15;
  }
  if (typeof entry.raRad === 'number') return (entry.raRad * 180) / Math.PI;
  return null;
}

function parseDecDeg(entry) {
  if (typeof entry.dec === 'number') return entry.dec;
  if (typeof entry.Dec === 'string') {
    const m = entry.Dec.match(/([+-]?)(\d+)°?\s*(\d+)[′']\s*([\d.]+)/);
    if (m) {
      const sign = m[1] === '-' ? -1 : 1;
      return sign * (Number(m[2]) + Number(m[3]) / 60 + Number(m[4]) / 3600);
    }
  }
  if (typeof entry.decRad === 'number') return (entry.decRad * 180) / Math.PI;
  return null;
}

async function fetchTextures() {
  await fs.mkdir(TEX_DIR, { recursive: true });
  for (const item of TEXTURES) {
    const dest = path.join(TEX_DIR, item.file);
    try {
      const existing = await fs.readFile(dest);
      if (isValidImage(existing, item.type)) {
        console.log(`[skip] ${item.file} (${(existing.length / 1024).toFixed(0)} KB)`);
        continue;
      }
    } catch {
      // not cached yet
    }
    const { buf, url } = await fetchWithMirrors(item.urls, (b) => isValidImage(b, item.type));
    await fs.writeFile(dest, buf);
    console.log(`[ok]   ${item.file} (${(buf.length / 1024).toFixed(0)} KB) <- ${new URL(url).hostname}`);
  }
}

async function fetchStarCatalog() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const dest = path.join(DATA_DIR, 'stars.json');

  const { buf, url } = await fetchWithMirrors(STAR_CATALOG_URLS, (b) => b.length > 50000);
  const raw = JSON.parse(new TextDecoder().decode(buf));
  if (!Array.isArray(raw)) throw new Error('Unexpected star catalog format');

  // Compact schema: [raDeg, decDeg, mag, kelvin]
  const compact = [];
  for (const s of raw) {
    const ra = parseRaDeg(s);
    const dec = parseDecDeg(s);
    const mag = Number(s.V ?? s.mag ?? s.vmag ?? s.N);
    const kelvin = Number(s.K ?? s.kelvin ?? 6200);
    if (ra === null || dec === null || !Number.isFinite(mag)) continue;
    if (mag > 6.6) continue;
    compact.push([
      Math.round(ra * 1000) / 1000,
      Math.round(dec * 1000) / 1000,
      Math.round(mag * 100) / 100,
      Math.round(Number.isFinite(kelvin) && kelvin > 1500 ? kelvin : 6200)
    ]);
  }

  if (compact.length < 3000) {
    throw new Error(`Parsed only ${compact.length} stars from ${url}`);
  }

  await fs.writeFile(dest, JSON.stringify(compact));
  const sizeKb = (await fs.stat(dest)).size / 1024;
  console.log(`[ok]   stars.json (${compact.length} real BSC5 stars, ${sizeKb.toFixed(0)} KB) <- ${new URL(url).hostname}`);
}

await fetchTextures();
await fetchStarCatalog();
console.log('All real astronomical assets verified!');
