import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/**
 * Constructs crisp, aerospace-authentic multi-part PBR spacecraft models
 * (ISS, JWST, Parker Solar Probe, Voyager 1, and Interplanetary Transfer Probe),
 * with an optional GLTFLoader upgrade hook for drop-in official NASA .glb models.
 */

function createSharedMaterials() {
  return {
    goldFoil: new THREE.MeshStandardMaterial({
      color: 0xf0b840,
      metalness: 0.92,
      roughness: 0.24
    }),
    goldMirror: new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      metalness: 0.94,
      roughness: 0.14,
      emissive: 0x6b4706,
      emissiveIntensity: 0.65
    }),
    silverKapton: new THREE.MeshStandardMaterial({
      color: 0xe6ecfc,
      metalness: 0.72,
      roughness: 0.28,
      emissive: 0x2a3550,
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide
    }),
    purpleKapton: new THREE.MeshStandardMaterial({
      color: 0x8f85c4,
      metalness: 0.72,
      roughness: 0.28,
      emissive: 0x261f44,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide
    }),
    solarCopper: new THREE.MeshStandardMaterial({
      color: 0xb87333,
      metalness: 0.62,
      roughness: 0.28,
      emissive: 0x241204,
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide
    }),
    solarBlue: new THREE.MeshStandardMaterial({
      color: 0x1a468a,
      metalness: 0.55,
      roughness: 0.22,
      emissive: 0x061530,
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide
    }),
    whiteThermal: new THREE.MeshStandardMaterial({
      color: 0xe8edf5,
      metalness: 0.2,
      roughness: 0.42
    }),
    titanium: new THREE.MeshStandardMaterial({
      color: 0x9aa4b4,
      metalness: 0.78,
      roughness: 0.34
    }),
    carbonShield: new THREE.MeshStandardMaterial({
      color: 0x23262d,
      metalness: 0.35,
      roughness: 0.65
    }),
    ionPlume: new THREE.MeshBasicMaterial({
      color: 0x4de8ff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  };
}

const MAT = createSharedMaterials();

/**
 * International Space Station (ISS):
 * Integrated backbone truss, pressurized white habitat modules + Node/Cupola,
 * thermal radiator panels, and 8 copper-gold solar array wings.
 */
export function buildISSModel() {
  const root = new THREE.Group();
  root.name = 'ISS_Model';

  // Integrated main truss along X
  const truss = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.11, 0.11), MAT.titanium);
  root.add(truss);

  // Pressurized habitat spine along Z (Destiny, Unity, Zvezda, Zarya)
  const coreHab = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 1.55, 16),
    MAT.whiteThermal
  );
  coreHab.rotation.x = Math.PI / 2;
  root.add(coreHab);

  // Side laboratory modules (Columbus & Kibo)
  const sideLabs = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.95, 14),
    MAT.whiteThermal
  );
  sideLabs.rotation.z = Math.PI / 2;
  sideLabs.position.z = 0.24;
  root.add(sideLabs);

  // Docking port & Cupola nadir viewport
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), MAT.goldFoil);
  cupola.position.set(0, -0.14, 0.05);
  root.add(cupola);

  // 2 thermal radiator wing pairs
  for (const sx of [-0.55, 0.55]) {
    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.015, 0.55), MAT.whiteThermal);
    rad.position.set(sx, 0, -0.34);
    root.add(rad);
  }

  // 4 pairs (8 wings) of iconic copper-gold photovoltaic solar arrays
  const solarGroup = new THREE.Group();
  solarGroup.name = 'ISS_SolarArrays';
  const wingX = [-1.45, -1.08, 1.08, 1.45];
  for (const x of wingX) {
    for (const sz of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.014, 1.02), MAT.solarCopper);
      wing.position.set(x, 0, sz * 0.62);
      solarGroup.add(wing);
    }
  }
  root.add(solarGroup);
  root.userData.solarGroup = solarGroup;
  return root;
}

/**
 * Hubble Space Telescope (HST):
 * Reflective silver aluminum optical tube, angled aperture door,
 * aft equipment bay, and twin deep-blue photovoltaic solar wings.
 */
export function buildHubbleModel() {
  const root = new THREE.Group();
  root.name = 'Hubble_Model';

  // Forward silver optical tube
  const tube = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 1.35, 20),
    MAT.silverKapton
  );
  tube.rotation.x = Math.PI / 2;
  tube.position.z = 0.25;
  root.add(tube);

  // Wider aft instrument shroud
  const aft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.3, 0.65, 20),
    MAT.titanium
  );
  aft.rotation.x = Math.PI / 2;
  aft.position.z = -0.58;
  root.add(aft);

  // Open aperture door lid at +Z
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), MAT.silverKapton);
  door.position.set(0, 0.24, 1.02);
  door.rotation.x = -0.55;
  root.add(door);

  // Twin blue solar array wings along X
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.02, 0.34), MAT.solarBlue);
    wing.position.set(sx * 0.86, 0, -0.15);
    root.add(wing);
  }

  // Dual high-gain communications dishes
  for (const sy of [-1, 1]) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.52, 8), MAT.titanium);
    mast.position.set(0, sy * 0.48, -0.35);
    root.add(mast);
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.06, 14, 1, true), MAT.whiteThermal);
    dish.position.set(0, sy * 0.74, -0.35);
    root.add(dish);
  }

  return root;
}

/**
 * James Webb Space Telescope (JWST):
 * 5-layer kite/diamond Kapton sunshield + 18-segment hexagonal gold primary mirror +
 * tripod secondary mirror boom. Local -Y faces the Sun (shield side).
 */
export function buildJWSTModel() {
  const root = new THREE.Group();
  root.name = 'JWST_Model';

  // 5-layer diamond Kapton sunshield
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(0, 1.25);
  shieldShape.lineTo(0.76, 0.1);
  shieldShape.lineTo(0, -1.05);
  shieldShape.lineTo(-0.76, 0.1);
  shieldShape.closePath();

  const shieldGeom = new THREE.ShapeGeometry(shieldShape);
  shieldGeom.rotateX(Math.PI / 2);

  for (let i = 0; i < 5; i++) {
    const s = 1.0 - i * 0.032;
    const layer = new THREE.Mesh(shieldGeom, i === 0 ? MAT.purpleKapton : MAT.silverKapton);
    layer.position.y = -0.16 + i * 0.048;
    layer.scale.set(s, 1, s);
    root.add(layer);
  }

  // 18-segment hexagonal gold-coated beryllium primary mirror (facing +Z, above shield)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0.56, -0.05);
  const hexGeom = new THREE.CylinderGeometry(0.115, 0.115, 0.035, 6);
  hexGeom.rotateX(Math.PI / 2);

  const rings = [
    [0, 0], // central baffle gap skipped below
    [1, 0], [-1, 0], [0.5, 0.866], [-0.5, 0.866], [0.5, -0.866], [-0.5, -0.866],
    [2, 0], [-2, 0], [1.5, 0.866], [-1.5, 0.866], [1.5, -0.866], [-1.5, -0.866],
    [1, 1.732], [-1, 1.732], [0, 1.732], [1, -1.732], [-1, -1.732], [0, -1.732]
  ];
  const pitch = 0.21;
  for (let i = 1; i < rings.length; i++) {
    const seg = new THREE.Mesh(hexGeom, MAT.goldMirror);
    seg.position.set(rings[i][0] * pitch, rings[i][1] * pitch, 0);
    mirrorGroup.add(seg);
  }
  root.add(mirrorGroup);

  // Aft black instrument module (ISIM) behind mirror
  const isim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.28), MAT.carbonShield);
  isim.position.set(0, 0.54, -0.24);
  root.add(isim);

  // Secondary mirror & 3 carbon tripod struts
  const secPos = new THREE.Vector3(0, 0.56, 0.72);
  const secMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.04, 12), MAT.goldMirror);
  secMirror.rotation.x = Math.PI / 2;
  secMirror.position.copy(secPos);
  root.add(secMirror);

  const anchors = [
    new THREE.Vector3(0, 0.94, -0.04),
    new THREE.Vector3(-0.34, 0.24, -0.04),
    new THREE.Vector3(0.34, 0.24, -0.04)
  ];
  for (const a of anchors) {
    const dir = secPos.clone().sub(a);
    const len = dir.length();
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 6), MAT.carbonShield);
    strut.position.copy(a).addScaledVector(dir, 0.5);
    strut.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    root.add(strut);
  }

  return root;
}

/**
 * Parker Solar Probe:
 * Hexagonal carbon-composite TPS heat shield oriented strictly toward +Z (Sun),
 * gold MLI bus behind shield, cooling radiator panels, and FIELDS whip antennas.
 */
export function buildParkerModel() {
  const root = new THREE.Group();
  root.name = 'Parker_Model';

  // Hexagonal TPS heat shield (+Z faces Sun)
  const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.09, 6), MAT.carbonShield);
  shield.rotation.x = Math.PI / 2;
  shield.position.z = 0.44;
  root.add(shield);

  // White ceramic sun-facing reflective coating on TPS front
  const tpsFace = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 6), MAT.whiteThermal);
  tpsFace.rotation.x = Math.PI / 2;
  tpsFace.position.z = 0.49;
  root.add(tpsFace);

  // Hexagonal gold spacecraft bus behind the shield
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.72, 6), MAT.goldFoil);
  bus.rotation.x = Math.PI / 2;
  bus.position.z = -0.06;
  root.add(bus);

  // 4 FIELDS electric-field whip antennas extending past shield edges
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 6), MAT.titanium);
    whip.position.set(Math.cos(ang) * 0.55, Math.sin(ang) * 0.55, 0.2);
    whip.rotation.z = ang - Math.PI / 2;
    root.add(whip);
  }

  // Rear magnetometer boom
  const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.0, 6), MAT.titanium);
  boom.rotation.x = Math.PI / 2;
  boom.position.z = -0.86;
  root.add(boom);

  return root;
}

/**
 * Voyager 1 Interstellar Probe:
 * Large 3.7m white high-gain parabolic antenna (+Z), decagonal gold bus,
 * RTG nuclear boom, and long magnetometer truss.
 */
export function buildVoyagerModel() {
  const root = new THREE.Group();
  root.name = 'Voyager1_Model';

  // Parabolic high-gain dish (LatheGeometry)
  const dishPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    dishPts.push(new THREE.Vector2(t * 0.78, t * t * 0.24));
  }
  const dishGeom = new THREE.LatheGeometry(dishPts, 28);
  dishGeom.rotateX(Math.PI / 2);
  const dish = new THREE.Mesh(dishGeom, MAT.whiteThermal);
  dish.position.z = 0.12;
  root.add(dish);

  // Feed horn in center of dish
  const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.36, 12), MAT.titanium);
  horn.rotation.x = Math.PI / 2;
  horn.position.z = 0.35;
  root.add(horn);

  // Decagonal gold-foil spacecraft bus + Golden Record disc
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10), MAT.goldFoil);
  bus.rotation.x = Math.PI / 2;
  bus.position.z = -0.05;
  root.add(bus);

  // RTG nuclear power boom
  const rtgBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 8), MAT.carbonShield);
  rtgBoom.rotation.z = Math.PI / 2;
  rtgBoom.position.set(0.68, -0.15, -0.12);
  root.add(rtgBoom);

  // Long fiberglass magnetometer boom
  const magBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 2.2, 6), MAT.titanium);
  magBoom.rotation.z = Math.PI / 2;
  magBoom.position.set(-1.18, 0.14, -0.12);
  root.add(magBoom);

  return root;
}

/**
 * Interplanetary Hohmann Transfer Probe:
 * Gold MLI orbiter with dual deep-blue solar wings, high-gain comm dish,
 * and glowing Hall-effect ion thruster exhaust cone along -Z.
 */
export function buildTransferProbeModel() {
  const root = new THREE.Group();
  root.name = 'TransferProbe_Model';

  const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.44, 8), MAT.goldFoil);
  bus.rotation.x = Math.PI / 2;
  root.add(bus);

  // High-gain antenna on top
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.1, 20, 1, true), MAT.whiteThermal);
  dish.position.set(0, 0.28, 0.05);
  dish.rotation.x = Math.PI;
  root.add(dish);

  // Dual photovoltaic wings
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.016, 0.32), MAT.solarBlue);
    wing.position.set(sx * 0.72, 0, 0);
    root.add(wing);
  }

  // Glowing blue Hall-effect ion exhaust plume (HDR emissive -> blooms cleanly)
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 16, 1, true), MAT.ionPlume);
  plume.rotation.x = -Math.PI / 2;
  plume.position.z = -0.64;
  root.add(plume);
  root.userData.plume = plume;

  return root;
}

/**
 * Optional hook to drop in official NASA .glb models dynamically.
 */
export async function loadOptionalNASAModel(url) {
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  return gltf.scene;
}
