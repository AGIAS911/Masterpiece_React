import * as THREE from 'three';

export const COMPANIONS_CATALOG = [
  {
    key: 'labib_bot',
    name: 'Labib Bot',
    rarity: 'Starter',
    required_xp: 0,
    accent: '#38bdf8',
    badgeClass: 'bg-sky-100 text-sky-700',
    description: 'Your loyal floating helper bot with a glowing golden halo.',
  },
  {
    key: 'star_owl',
    name: 'Luna Owl',
    rarity: 'Common',
    required_xp: 300,
    accent: '#a855f7',
    badgeClass: 'bg-purple-100 text-purple-700',
    description: 'A wise starlight owl that watches over your daily checks.',
  },
  {
    key: 'emerald_fox',
    name: 'Spark Fox',
    rarity: 'Rare',
    required_xp: 750,
    accent: '#10b981',
    badgeClass: 'bg-emerald-100 text-emerald-700',
    description: 'A quick emerald spirit fox powered by healthy meal energy.',
  },
  {
    key: 'crystal_wolf',
    name: 'Frost Wolf',
    rarity: 'Rare',
    required_xp: 1300,
    accent: '#06b6d4',
    badgeClass: 'bg-cyan-100 text-cyan-700',
    description: 'A brave crystal wolf guardian with an icy energy aura.',
  },
  {
    key: 'sky_griffin',
    name: 'Aero Griffin',
    rarity: 'Epic',
    required_xp: 2000,
    accent: '#f59e0b',
    badgeClass: 'bg-amber-100 text-amber-800',
    description: 'A noble winged griffin that soars across the Hero Mansion.',
  },
  {
    key: 'solar_phoenix',
    name: 'Solar Phoenix',
    rarity: 'Mythic',
    required_xp: 2750,
    accent: '#f97316',
    badgeClass: 'bg-orange-100 text-orange-700',
    description: 'A radiant firebird radiating golden warmth and strength.',
  },
  {
    key: 'cosmic_dragon',
    name: 'Astra Dragon',
    rarity: 'Legendary',
    required_xp: 3500,
    accent: '#7c3aed',
    badgeClass: 'bg-violet-100 text-violet-700',
    description: 'The legendary starry dragon reserved for true Tawazun champions.',
  },
];

function stdMat(color, emissive = 0x000000, emissiveIntensity = 0.2, roughness = 0.35) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    roughness,
  });
}

function addEyes(parent, xOffset, y, z, color = 0xfef08a, radius = 0.065) {
  const mat = new THREE.MeshBasicMaterial({ color });
  const left = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), mat);
  left.position.set(-xOffset, y, z);
  const right = new THREE.Mesh(new THREE.SphereGeometry(radius, 10, 10), mat);
  right.position.set(xOffset, y, z);
  parent.add(left, right);
}

function buildLabibBot() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 18, 18),
    stdMat(0x38bdf8, 0x0284c7, 0.4, 0.25)
  );
  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.2, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  visor.position.set(0, 0.04, 0.28);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.04, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  halo.rotation.x = Math.PI / 2;
  halo.position.y = 0.45;
  group.add(body, visor, halo);

  return {
    group,
    animate(now, dt) {
      group.rotation.y += dt * 1.1;
      halo.rotation.z = Math.sin(now * 0.004) * 0.25;
    },
  };
}

function buildStarOwl() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 16, 16),
    stdMat(0x7e22ce, 0x581c87, 0.25, 0.4)
  );
  body.scale.set(0.95, 1.15, 0.9);

  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    stdMat(0xf3e8ff, 0xe9d5ff, 0.15)
  );
  belly.position.set(0, -0.06, 0.2);

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.18, 6),
    stdMat(0xfacc15, 0xca8a04, 0.2)
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.06, 0.36);

  const earGeo = new THREE.ConeGeometry(0.09, 0.22, 6);
  const earMat = stdMat(0xc084fc, 0x9333ea, 0.3);
  const earL = new THREE.Mesh(earGeo, earMat);
  earL.position.set(-0.2, 0.38, 0.02);
  earL.rotation.z = 0.3;
  const earR = new THREE.Mesh(earGeo, earMat);
  earR.position.set(0.2, 0.38, 0.02);
  earR.rotation.z = -0.3;

  const wingGeo = new THREE.BoxGeometry(0.45, 0.1, 0.24);
  const wingMat = stdMat(0x9333ea, 0x6b21a8, 0.3);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.42, 0.05, -0.02);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.42, 0.05, -0.02);

  addEyes(group, 0.14, 0.14, 0.29, 0xfef08a, 0.075);
  group.add(body, belly, beak, earL, earR, wingL, wingR);

  return {
    group,
    animate(now) {
      const flap = Math.sin(now * 0.012) * 0.55;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
      group.rotation.y = Math.sin(now * 0.002) * 0.4;
    },
  };
}

function buildEmeraldFox() {
  const group = new THREE.Group();
  const torso = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.62),
    stdMat(0x10b981, 0x059669, 0.3)
  );
  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 14, 14),
    stdMat(0x34d399, 0x059669, 0.25)
  );
  head.position.set(0, 0.18, 0.34);

  const snout = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.22, 6),
    stdMat(0xd1fae5, 0x6ee7b7, 0.2)
  );
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.12, 0.58);

  const earGeo = new THREE.ConeGeometry(0.09, 0.26, 5);
  const earMat = stdMat(0x047857, 0x10b981, 0.35);
  const earL = new THREE.Mesh(earGeo, earMat);
  earL.position.set(-0.15, 0.44, 0.3);
  earL.rotation.z = 0.22;
  const earR = new THREE.Mesh(earGeo, earMat);
  earR.position.set(0.15, 0.44, 0.3);
  earR.rotation.z = -0.22;

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.17, 0.58, 8),
    stdMat(0x6ee7b7, 0x10b981, 0.55)
  );
  tail.rotation.x = -Math.PI / 2.6;
  tail.position.set(0, 0.16, -0.46);

  const orb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  orb.position.set(0, 0.62, 0);

  addEyes(group, 0.11, 0.21, 0.55, 0x0f172a, 0.045);
  group.add(torso, head, snout, earL, earR, tail, orb);

  return {
    group,
    animate(now, dt) {
      tail.rotation.z = Math.sin(now * 0.011) * 0.38;
      orb.rotation.y += dt * 3;
      orb.position.y = 0.62 + Math.sin(now * 0.006) * 0.08;
      group.rotation.y = Math.sin(now * 0.0022) * 0.35;
    },
  };
}

function buildCrystalWolf() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.38, 0.68),
    stdMat(0x0ea5e9, 0x0284c7, 0.35)
  );
  const mane = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    stdMat(0xbae6fd, 0x38bdf8, 0.5)
  );
  mane.position.set(0, 0.08, 0.26);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.32, 0.38),
    stdMat(0x38bdf8, 0x0369a1, 0.3)
  );
  head.position.set(0, 0.22, 0.42);

  const earGeo = new THREE.ConeGeometry(0.08, 0.25, 4);
  const earMat = stdMat(0xe0f2fe, 0x7dd3fc, 0.5);
  const earL = new THREE.Mesh(earGeo, earMat);
  earL.position.set(-0.14, 0.45, 0.38);
  const earR = new THREE.Mesh(earGeo, earMat);
  earR.position.set(0.14, 0.45, 0.38);

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.14, 0.55, 6),
    stdMat(0x7dd3fc, 0x38bdf8, 0.55)
  );
  tail.rotation.x = -Math.PI / 2.4;
  tail.position.set(0, 0.2, -0.46);

  const frostRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.035, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  );
  frostRing.rotation.x = Math.PI / 2;
  frostRing.position.y = -0.22;

  addEyes(group, 0.1, 0.24, 0.62, 0xe0f2fe, 0.05);
  group.add(body, mane, head, earL, earR, tail, frostRing);

  return {
    group,
    animate(now, dt) {
      tail.rotation.z = Math.sin(now * 0.01) * 0.3;
      frostRing.rotation.z += dt * 2.2;
      group.rotation.y = Math.sin(now * 0.002) * 0.32;
    },
  };
}

function buildSkyGriffin() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 16, 16),
    stdMat(0xd97706, 0xb45309, 0.3)
  );
  body.scale.set(0.95, 0.95, 1.35);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 14),
    stdMat(0xfef3c7, 0xfde68a, 0.25)
  );
  head.position.set(0, 0.26, 0.36);

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.09, 0.22, 6),
    stdMat(0xf59e0b, 0xd97706, 0.35)
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.22, 0.62);

  const wingGeo = new THREE.BoxGeometry(0.68, 0.08, 0.34);
  const wingMat = stdMat(0xfbbf24, 0xf59e0b, 0.45);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.56, 0.16, 0);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.56, 0.16, 0);

  const crest = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.24, 5),
    stdMat(0xf59e0b, 0xfbbf24, 0.4)
  );
  crest.position.set(0, 0.5, 0.3);
  crest.rotation.x = -0.45;

  addEyes(group, 0.11, 0.28, 0.54, 0x0284c7, 0.05);
  group.add(body, head, beak, wingL, wingR, crest);

  return {
    group,
    animate(now) {
      const flap = Math.sin(now * 0.013) * 0.6;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
      group.rotation.y = Math.sin(now * 0.0024) * 0.35;
    },
  };
}

function buildSolarPhoenix() {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 16, 16),
    stdMat(0xf97316, 0xea580c, 0.65, 0.25)
  );
  core.scale.set(0.9, 1.0, 1.25);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 14, 14),
    stdMat(0xfacc15, 0xf59e0b, 0.6)
  );
  head.position.set(0, 0.28, 0.32);

  const beak = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.18, 6),
    stdMat(0xfef08a, 0xfacc15, 0.5)
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.24, 0.54);

  const wingGeo = new THREE.BoxGeometry(0.76, 0.07, 0.32);
  const wingMat = stdMat(0xef4444, 0xf97316, 0.7);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.58, 0.12, -0.02);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.58, 0.12, -0.02);

  const tailFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.7, 7),
    stdMat(0xfacc15, 0xf97316, 0.85)
  );
  tailFlame.rotation.x = -Math.PI / 2.2;
  tailFlame.position.set(0, 0.06, -0.58);

  const emberRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.04, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  emberRing.rotation.x = Math.PI / 2.3;

  addEyes(group, 0.09, 0.3, 0.49, 0xffffff, 0.045);
  group.add(core, head, beak, wingL, wingR, tailFlame, emberRing);

  return {
    group,
    animate(now, dt) {
      const flap = Math.sin(now * 0.015) * 0.65;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
      emberRing.rotation.z += dt * 2.8;
      tailFlame.scale.y = 0.9 + Math.sin(now * 0.018) * 0.18;
      group.rotation.y = Math.sin(now * 0.0025) * 0.38;
    },
  };
}

function buildCosmicDragon() {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 18, 18),
    stdMat(0x6d28d9, 0x4c1d95, 0.5, 0.25)
  );
  body.scale.set(0.95, 0.95, 1.45);

  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 14, 14),
    stdMat(0xfacc15, 0xeab308, 0.45)
  );
  belly.position.set(0, -0.1, 0.15);

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.3, 0.44),
    stdMat(0x7c3aed, 0x5b21b6, 0.55)
  );
  head.position.set(0, 0.28, 0.46);

  const hornGeo = new THREE.ConeGeometry(0.065, 0.3, 6);
  const hornMat = stdMat(0xfacc15, 0xf59e0b, 0.65);
  const hornL = new THREE.Mesh(hornGeo, hornMat);
  hornL.position.set(-0.14, 0.5, 0.38);
  hornL.rotation.x = -0.45;
  hornL.rotation.z = 0.2;
  const hornR = new THREE.Mesh(hornGeo, hornMat);
  hornR.position.set(0.14, 0.5, 0.38);
  hornR.rotation.x = -0.45;
  hornR.rotation.z = -0.2;

  const wingGeo = new THREE.BoxGeometry(0.9, 0.07, 0.4);
  const wingMat = stdMat(0x4c1d95, 0x9333ea, 0.65);
  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.68, 0.2, -0.02);
  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.68, 0.2, -0.02);

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.85, 7),
    stdMat(0x5b21b6, 0x7c3aed, 0.5)
  );
  tail.rotation.x = -Math.PI / 2.2;
  tail.position.set(0, 0.04, -0.72);

  const starOrbit = new THREE.Group();
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.03, 8, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  orbitRing.rotation.x = Math.PI / 2.2;
  const starGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  starGem.position.set(0.75, 0.1, 0);
  starOrbit.add(orbitRing, starGem);

  addEyes(group, 0.11, 0.32, 0.69, 0x38bdf8, 0.055);
  group.add(body, belly, head, hornL, hornR, wingL, wingR, tail, starOrbit);

  return {
    group,
    animate(now, dt) {
      const flap = Math.sin(now * 0.011) * 0.58;
      wingL.rotation.z = flap;
      wingR.rotation.z = -flap;
      tail.rotation.z = Math.sin(now * 0.008) * 0.25;
      starOrbit.rotation.y += dt * 2.4;
      group.rotation.y = Math.sin(now * 0.002) * 0.32;
    },
  };
}

export function buildCompanion3D(companionKey = 'labib_bot') {
  switch (companionKey) {
    case 'star_owl':
      return buildStarOwl();
    case 'emerald_fox':
      return buildEmeraldFox();
    case 'crystal_wolf':
      return buildCrystalWolf();
    case 'sky_griffin':
      return buildSkyGriffin();
    case 'solar_phoenix':
      return buildSolarPhoenix();
    case 'cosmic_dragon':
      return buildCosmicDragon();
    case 'labib_bot':
    default:
      return buildLabibBot();
  }
}

export function disposeGroupResources(group) {
  if (!group) return;
  group.traverse((child) => {
    if (child.isMesh) {
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material?.dispose();
      }
    }
  });
}