import * as THREE from 'three';

export const HOUSE_BOUNDS = {
  minX: -12.2,
  maxX: 12.2,
  minZ: -9.2,
  maxZ: 9.2,
};

export const STATIONS_3D = [
  { id: 'kitchen', name: 'Smart Kitchen', label: 'AI Meal Scan', icon: '🍳', x: -5.8, z: -5.2, color: 0xf59e0b, hex: '#f59e0b' },
  { id: 'clinic', name: 'Health Corner', label: 'Glucose, Insulin & Weight', icon: '🩸', x: 6.2, z: -5.2, color: 0x10b981, hex: '#10b981' },
  { id: 'bedroom', name: 'Hero Bedroom', label: 'Magic Mirror (AI)', icon: '🪞', x: -5.8, z: 5.2, color: 0xec4899, hex: '#ec4899' },
  { id: 'playroom', name: 'AR Workout', label: 'Camera Fitness Game', icon: '📸', x: 6.8, z: 5.4, color: 0x38bdf8, hex: '#38bdf8' },
  { id: 'gifts', name: 'Gift Chest', label: 'Doctor Gifts', icon: '🎁', x: 0, z: -2.4, color: 0xfacc15, hex: '#eab308', optional: true },
];

export const COLLIDERS_3D = [
  // Interior divider walls (wide doorways left open in the middle)
  { minX: -0.35, maxX: 0.35, minZ: -10, maxZ: -4.2 },
  { minX: -0.35, maxX: 0.35, minZ: 4.2, maxZ: 10 },
  { minX: -13, maxX: -4.8, minZ: -0.35, maxZ: 0.35 },
  { minX: 4.8, maxX: 13, minZ: -0.35, maxZ: 0.35 },

  // Smart Kitchen furniture
  { minX: -12.6, maxX: -10.3, minZ: -9.8, maxZ: -7.8 }, // Fridge
  { minX: -10.1, maxX: -2.4, minZ: -9.8, maxZ: -7.8 },  // Counter
  { minX: -11.5, maxX: -7.5, minZ: -4.1, maxZ: -1.1 },  // Dining table & stools

  // Health Corner furniture
  { minX: 1.2, maxX: 2.8, minZ: -9.6, maxZ: -8.0 },     // Plant
  { minX: 3.2, maxX: 9.6, minZ: -9.8, maxZ: -7.7 },     // Clinic desk
  { minX: 10.2, maxX: 12.5, minZ: -9.8, maxZ: -7.7 },   // Insulin cooler

  // Hero Bedroom furniture
  { minX: -12.5, maxX: -10.4, minZ: 0.8, maxZ: 2.6 },   // Nightstand
  { minX: -12.5, maxX: -8.6, minZ: 2.7, maxZ: 8.1 },    // Hero Bed
  { minX: -8.3, maxX: -4.1, minZ: 0.6, maxZ: 2.4 },     // Magic Mirror vanity
  { minX: -4.4, maxX: -1.1, minZ: 8.1, maxZ: 9.6 },     // Bookshelf

  // AR Workout Arena furniture
  { minX: 3.8, maxX: 10.4, minZ: 0.6, maxZ: 2.3 },      // AR Screen wall
  { minX: 10.6, maxX: 12.5, minZ: 1.2, maxZ: 3.2 },     // Beanbag
  { minX: 1.3, maxX: 4.6, minZ: 8.2, maxZ: 9.6 },       // Trophy shelf
  { minX: 8.8, maxX: 12.4, minZ: 8.2, maxZ: 9.6 },      // Dumbbell rack
];

function makeCanvasTexture(width, height, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function createFloorTextures() {
  const grass = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#22c55e' : '#86efac';
      ctx.fillRect((i * 53) % w, (i * 97) % h, 5, 10);
    }
  }, 12, 10);

  const kitchenTile = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fde6c4';
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
    ctx.strokeStyle = 'rgba(180,83,9,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, w / 2, h / 2);
    ctx.strokeRect(w / 2, h / 2, w / 2, h / 2);
  }, 6, 5);

  const clinicTile = makeCanvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ecfeff');
    g.addColorStop(1, '#d1fae5');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(14,165,233,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
  }, 7, 5);

  const woodPlanks = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#d9a875';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#e3b583' : '#cf9b66';
      ctx.fillRect(0, y, w, 30);
      ctx.fillStyle = 'rgba(120,53,15,0.22)';
      ctx.fillRect(0, y + 30, w, 2);
      const seam = (y / 32) % 2 === 0 ? 80 : 180;
      ctx.fillRect(seam, y, 2, 32);
    }
  }, 4, 4);

  const arCyber = makeCanvasTexture(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#171c3a';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(56,189,248,0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, w - 2, h - 2);
    ctx.fillStyle = 'rgba(129,140,248,0.15)';
    ctx.fillRect(6, 6, w - 12, h - 12);
  }, 7, 5);

  return { grass, kitchenTile, clinicTile, woodPlanks, arCyber };
}

function addBox(parent, w, h, d, color, x, y, z, opts = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.08,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    map: opts.map ?? null,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

function addTree(parent, x, z, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 2.2, 8),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliageColors = [0x15803d, 0x16a34a, 0x22c55e];
  const crown = new THREE.Group();
  [
    { y: 2.5, r: 1.45, x: 0, z: 0 },
    { y: 3.3, r: 1.15, x: 0.35, z: 0.2 },
    { y: 3.1, r: 1.05, x: -0.4, z: -0.2 },
    { y: 3.9, r: 0.85, x: 0, z: 0 },
  ].forEach((b, i) => {
    const leaf = new THREE.Mesh(
      new THREE.DodecahedronGeometry(b.r, 1),
      new THREE.MeshStandardMaterial({
        color: foliageColors[i % foliageColors.length],
        roughness: 0.75,
      })
    );
    leaf.position.set(b.x, b.y, b.z);
    leaf.castShadow = true;
    crown.add(leaf);
  });

  tree.add(crown);
  parent.add(tree);
  return crown;
}

function addIndoorPlant(parent, x, z, potColor = 0xea580c) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.34, 0.65, 12),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.6 })
  );
  pot.position.y = 0.33;
  pot.castShadow = true;
  g.add(pot);

  const bush = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.58, 1),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 })
  );
  bush.position.y = 0.92;
  bush.castShadow = true;
  g.add(bush);

  parent.add(g);
}

function createLabelSprite(text, accentHex) {
  const tex = makeCanvasTexture(320, 84, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    ctx.beginPath();
    ctx.roundRect(10, 14, w - 20, h - 28, 28);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(3.8, 1.0, 1);
  return sprite;
}

function createWindowOnWall(parent, x, y, z, width = 3.2, height = 1.65) {
  addBox(parent, width + 0.25, height + 0.25, 0.28, 0xfef3c7, x, y, z, { castShadow: false });
  addBox(parent, width, height, 0.32, 0x7dd3fc, x, y, z, {
    emissive: 0x38bdf8,
    emissiveIntensity: 0.45,
    roughness: 0.15,
    castShadow: false,
  });
  addBox(parent, 0.12, height, 0.36, 0xfef3c7, x, y, z, { castShadow: false });
  addBox(parent, width, 0.12, 0.36, 0xfef3c7, x, y, z, { castShadow: false });
}

export function buildHeroMansion3D(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const animated = {
    trees: [],
    clouds: [],
    holoRings: [],
    sparkles: [],
    stationBeacons: {},
    ecgCanvas: null,
    ecgCtx: null,
    ecgTexture: null,
    giftGroup: null,
  };

  const textures = createFloorTextures();

  // ================= 1. LIGHTING =================
  const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x86efac, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff7ed, 1.35);
  sun.position.set(16, 28, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 70;
  sun.shadow.camera.left = -22;
  sun.shadow.camera.right = 22;
  sun.shadow.camera.top = 20;
  sun.shadow.camera.bottom = -20;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Accent room lights
  const bedroomLampLight = new THREE.PointLight(0xfde047, 1.4, 9);
  bedroomLampLight.position.set(-11.4, 2.3, 1.7);
  scene.add(bedroomLampLight);

  const arNeonLight = new THREE.PointLight(0x38bdf8, 2.2, 13);
  arNeonLight.position.set(6.8, 3.2, 4.8);
  scene.add(arNeonLight);

  const clinicGlowLight = new THREE.PointLight(0x34d399, 0.9, 10);
  clinicGlowLight.position.set(6.4, 2.8, -6.5);
  scene.add(clinicGlowLight);

  // ================= 2. OUTDOOR GARDEN & FOUNDATION =================
  const lawn = new THREE.Mesh(
    new THREE.PlaneGeometry(76, 62),
    new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.92 })
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.28;
  lawn.receiveShadow = true;
  root.add(lawn);

  // Stone foundation plinth under mansion
  addBox(root, 27.2, 0.32, 21.2, 0x94a3b8, 0, -0.16, 0, { receiveShadow: true });

  // Front garden stone stepping pathway
  for (let i = 0; i < 4; i++) {
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1 - i * 0.06, 1.2 - i * 0.06, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
    );
    stone.position.set(i % 2 === 0 ? -0.2 : 0.25, -0.22, 11.6 + i * 2.1);
    stone.receiveShadow = true;
    root.add(stone);
  }

  // Wooden front porch welcome mat
  addBox(root, 4.2, 0.08, 1.5, 0xd97706, 0, 0.02, 10.6, { castShadow: false });

  // Surrounding lush trees
  [
    [-17.5, -12, 1.15],
    [-18.5, -3, 0.95],
    [-17.2, 8.5, 1.1],
    [17.5, -11.5, 1.2],
    [18.2, 1, 0.95],
    [17.2, 9.5, 1.05],
    [-9.5, -14.5, 1.25],
    [0, -15.2, 1.1],
    [9.8, -14.2, 1.15],
  ].forEach(([tx, tz, sc]) => {
    animated.trees.push(addTree(root, tx, tz, sc));
  });

  // Colorful garden flower beds along front of house
  const flowerColors = [0xf43f5e, 0xfacc15, 0xa855f7, 0x38bdf8, 0xfb923c];
  for (let i = 0; i < 16; i++) {
    const fx = i < 8 ? -12 + i * 1.15 : 4.2 + (i - 8) * 1.15;
    const fz = 11.2 + (i % 2) * 0.65;
    const flower = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 8, 8),
      new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length] })
    );
    flower.position.set(fx, -0.02, fz);
    root.add(flower);
  }

  // Fluffy high clouds drifting across background
  for (let i = 0; i < 4; i++) {
    const cloud = new THREE.Group();
    const cMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    [
      [0, 0, 0, 1.4],
      [1.2, -0.2, 0.2, 1.0],
      [-1.1, -0.15, -0.1, 1.05],
    ].forEach(([cx, cy, cz, r]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), cMat);
      puff.position.set(cx, cy, cz);
      cloud.add(puff);
    });
    cloud.position.set(-22 + i * 15, 10.5 + (i % 2) * 1.8, -19 - (i % 2) * 3);
    root.add(cloud);
    animated.clouds.push(cloud);
  }

  // ================= 3. FOUR ROOM FLOORS & CENTER FOYER =================
  const addFloor = (w, d, tex, x, z) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78 })
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.01, z);
    mesh.receiveShadow = true;
    root.add(mesh);
  };

  addFloor(13, 10, textures.kitchenTile, -6.5, -5);
  addFloor(13, 10, textures.clinicTile, 6.5, -5);
  addFloor(13, 10, textures.woodPlanks, -6.5, 5);
  addFloor(13, 10, textures.arCyber, 6.5, 5);

  // Grand circular center foyer medallion rug
  const foyerOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.25, 0.05, 32),
    new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.85 })
  );
  foyerOuter.position.set(0, 0.03, 0);
  foyerOuter.receiveShadow = true;
  root.add(foyerOuter);

  const foyerInner = new THREE.Mesh(
    new THREE.CylinderGeometry(2.75, 2.75, 0.06, 32),
    new THREE.MeshStandardMaterial({ color: 0xeef2ff, roughness: 0.85 })
  );
  foyerInner.position.set(0, 0.035, 0);
  foyerInner.receiveShadow = true;
  root.add(foyerInner);

  const foyerGoldRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.75, 0.08, 8, 40),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.3 })
  );
  foyerGoldRing.rotation.x = Math.PI / 2;
  foyerGoldRing.position.set(0, 0.07, 0);
  root.add(foyerGoldRing);

  // ================= 4. 3D CUTAWAY WALLS =================
  const wallColor = 0xf8fafc;
  const trimColor = 0x312e81;

  // Back wall (full height)
  addBox(root, 26.6, 3.4, 0.5, wallColor, 0, 1.7, -10.15);
  addBox(root, 26.8, 0.25, 0.65, trimColor, 0, 3.48, -10.15);
  createWindowOnWall(root, -6.5, 2.1, -10.15, 3.4, 1.5);
  createWindowOnWall(root, 6.5, 2.1, -10.15, 3.4, 1.5);

  // Left & Right outer walls
  addBox(root, 0.5, 3.4, 20.6, wallColor, -13.15, 1.7, 0);
  addBox(root, 0.65, 0.25, 20.8, trimColor, -13.15, 3.48, 0);
  addBox(root, 0.5, 3.4, 20.6, wallColor, 13.15, 1.7, 0);
  addBox(root, 0.65, 0.25, 20.8, trimColor, 13.15, 3.48, 0);

  // Front cutaway low walls (leaving grand front doorway)
  addBox(root, 10.6, 0.55, 0.45, 0xe2e8f0, -7.8, 0.28, 10.15);
  addBox(root, 10.6, 0.55, 0.45, 0xe2e8f0, 7.8, 0.28, 10.15);
  addBox(root, 10.7, 0.14, 0.55, trimColor, -7.8, 0.6, 10.15);
  addBox(root, 10.7, 0.14, 0.55, trimColor, 7.8, 0.6, 10.15);

  // Interior Room Divider Walls (stylish half-height in front so view is never obstructed)
  addBox(root, 0.45, 2.6, 5.8, 0xf1f5f9, 0, 1.3, -7.1);
  addBox(root, 0.55, 0.18, 5.9, 0x6366f1, 0, 2.65, -7.1);

  addBox(root, 0.45, 1.35, 5.8, 0xf1f5f9, 0, 0.68, 7.1);
  addBox(root, 0.55, 0.15, 5.9, 0x6366f1, 0, 1.4, 7.1);

  addBox(root, 8.2, 1.5, 0.45, 0xf1f5f9, -8.9, 0.75, 0);
  addBox(root, 8.3, 0.16, 0.55, 0xf59e0b, -8.9, 1.54, 0);

  addBox(root, 8.2, 1.5, 0.45, 0xf1f5f9, 8.9, 0.75, 0);
  addBox(root, 8.3, 0.16, 0.55, 0x38bdf8, 8.9, 1.54, 0);

  // ================= 5. SMART KITCHEN (TOP-LEFT) =================
  // Sky-blue Retro Smart Fridge
  addBox(root, 1.9, 2.9, 1.7, 0x0ea5e9, -11.5, 1.45, -8.9, { roughness: 0.25, metalness: 0.2 });
  addBox(root, 1.75, 0.06, 1.76, 0x0369a1, -11.5, 1.85, -8.9);
  addBox(root, 0.1, 0.55, 0.12, 0xf8fafc, -10.75, 2.35, -8.0);
  addBox(root, 0.1, 0.75, 0.12, 0xf8fafc, -10.75, 1.15, -8.0);

  // Marble Countertop + Cabinets + Sink + Stove
  addBox(root, 7.2, 1.25, 1.7, 0x92400e, -6.3, 0.63, -8.9);
  addBox(root, 7.35, 0.16, 1.82, 0xf8fafc, -6.3, 1.3, -8.9, { roughness: 0.2 });
  // Sink basin + faucet
  addBox(root, 1.5, 0.08, 1.0, 0x94a3b8, -8.4, 1.37, -8.9, { metalness: 0.6 });
  addBox(root, 0.12, 0.5, 0.12, 0x64748b, -8.4, 1.62, -9.45, { metalness: 0.7 });
  // Induction stove + glowing burners + soup pot
  addBox(root, 2.2, 0.08, 1.2, 0x1e293b, -4.4, 1.38, -8.9);
  [-4.95, -3.85].forEach((bx) => {
    const burner = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 16),
      new THREE.MeshBasicMaterial({ color: 0xfb923c, side: THREE.DoubleSide })
    );
    burner.rotation.x = -Math.PI / 2;
    burner.position.set(bx, 1.44, -8.9);
    root.add(burner);
  });
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.3, 0.36, 14),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 })
  );
  pot.position.set(-4.95, 1.6, -8.9);
  pot.castShadow = true;
  root.add(pot);

  // Breakfast Table + Stools + Fresh Fruit Bowl
  addBox(root, 3.0, 0.18, 2.2, 0xd97706, -9.5, 1.1, -2.6);
  [
    [-10.8, -3.5],
    [-8.2, -3.5],
    [-10.8, -1.7],
    [-8.2, -1.7],
  ].forEach(([lx, lz]) => {
    addBox(root, 0.18, 1.1, 0.18, 0x78350f, lx, 0.55, lz);
  });
  [
    [-11.3, -2.6],
    [-7.7, -2.6],
  ].forEach(([sx, sz]) => {
    const stool = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.38, 0.7, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 })
    );
    stool.position.set(sx, 0.35, sz);
    stool.castShadow = true;
    root.add(stool);
  });
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.35, 0.25, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })
  );
  bowl.position.set(-9.5, 1.32, -2.6);
  root.add(bowl);
  [
    [-9.65, 1.48, -2.5, 0xef4444],
    [-9.35, 1.5, -2.65, 0x22c55e],
    [-9.52, 1.54, -2.72, 0xfacc15],
  ].forEach(([fx, fy, fz, col]) => {
    const fruit = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({ color: col })
    );
    fruit.position.set(fx, fy, fz);
    root.add(fruit);
  });

  // ================= 6. HEALTH CORNER (TOP-RIGHT) =================
  addIndoorPlant(root, 2.0, -8.8, 0x0d9488);

  // Medical Telemetry Desk
  addBox(root, 6.0, 1.25, 1.8, 0xffffff, 6.4, 0.63, -8.8, { roughness: 0.35 });
  addBox(root, 6.1, 0.14, 1.9, 0x5eead4, 6.4, 1.28, -8.8);

  // Live animated ECG / Glucose Monitor
  const ecgCanvas = document.createElement('canvas');
  ecgCanvas.width = 256;
  ecgCanvas.height = 128;
  const ecgCtx = ecgCanvas.getContext('2d');
  const ecgTexture = new THREE.CanvasTexture(ecgCanvas);
  ecgTexture.colorSpace = THREE.SRGBColorSpace;
  animated.ecgCanvas = ecgCanvas;
  animated.ecgCtx = ecgCtx;
  animated.ecgTexture = ecgTexture;

  addBox(root, 2.4, 1.45, 0.22, 0x0f172a, 6.4, 2.15, -9.2);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 1.15),
    new THREE.MeshBasicMaterial({ map: ecgTexture })
  );
  screenMesh.position.set(6.4, 2.15, -9.07);
  root.add(screenMesh);
  addBox(root, 0.35, 0.4, 0.25, 0x334155, 6.4, 1.5, -9.2);

  // Insulin Mini-Cooler & First-Aid Cabinet
  addBox(root, 2.0, 2.2, 1.8, 0xf8fafc, 11.4, 1.1, -8.8, { roughness: 0.3 });
  addBox(root, 0.8, 0.24, 0.12, 0xef4444, 11.4, 1.45, -7.88);
  addBox(root, 0.24, 0.8, 0.12, 0xef4444, 11.4, 1.45, -7.88);

  // Walkable Smart Digital Weight Scale on floor
  addBox(root, 1.4, 0.12, 1.3, 0xffffff, 10.6, 0.07, -3.2, { roughness: 0.2 });
  addBox(root, 0.7, 0.14, 0.3, 0x0f172a, 10.6, 0.08, -3.6);
  addBox(root, 0.45, 0.15, 0.14, 0x34d399, 10.6, 0.085, -3.6, { emissive: 0x10b981, emissiveIntensity: 0.8 });

  // ================= 7. HERO BEDROOM (BOTTOM-LEFT) =================
  // Nightstand + Glowing Warm Lamp
  addBox(root, 1.5, 1.1, 1.5, 0x92400e, -11.5, 0.55, 1.7);
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 0.4, 12),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.4 })
  );
  lampBase.position.set(-11.5, 1.3, 1.7);
  root.add(lampBase);
  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.55, 0.65, 14),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfacc15,
      emissiveIntensity: 0.9,
    })
  );
  lampShade.position.set(-11.5, 1.75, 1.7);
  root.add(lampShade);

  // Cozy Superhero Bed
  addBox(root, 3.4, 0.75, 4.9, 0x78350f, -10.6, 0.38, 5.4);
  addBox(root, 3.5, 1.8, 0.3, 0x78350f, -10.6, 0.9, 3.0); // Headboard
  addBox(root, 3.05, 0.38, 4.5, 0xf8fafc, -10.6, 0.88, 5.45); // Mattress
  addBox(root, 2.2, 0.35, 0.95, 0xffffff, -10.6, 1.15, 3.85); // Fluffy Pillow
  addBox(root, 3.12, 0.42, 3.1, 0x2563eb, -10.6, 0.96, 6.2); // Blue Duvet
  addBox(root, 3.14, 0.44, 0.45, 0xe0f2fe, -10.6, 0.97, 4.75); // Folded sheet
  const bedStar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.48, 0.48, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 0.3 })
  );
  bedStar.position.set(-10.6, 1.18, 6.3);
  root.add(bedStar);

  // Ornate Magic AI Mirror & Vanity
  addBox(root, 3.8, 1.1, 1.4, 0x7c2d12, -6.2, 0.55, 1.3);
  addBox(root, 2.7, 2.2, 0.22, 0xfacc15, -6.2, 2.15, 0.85, { metalness: 0.45, roughness: 0.25 });
  addBox(root, 2.3, 1.85, 0.26, 0xc4b5fd, -6.2, 2.15, 0.86, {
    emissive: 0x38bdf8,
    emissiveIntensity: 0.55,
    roughness: 0.1,
  });

  // Floating magic sparkles near mirror
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfef08a : 0x38bdf8 })
    );
    sp.position.set(-7.2 + i * 0.42, 1.7 + (i % 3) * 0.45, 1.35);
    sp.userData = { baseY: sp.position.y, phase: i * 1.1 };
    root.add(sp);
    animated.sparkles.push(sp);
  }

  // Bedroom Plush Pink Star Rug
  const bedRug = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.05, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.9 })
  );
  bedRug.position.set(-5.8, 0.03, 5.2);
  bedRug.receiveShadow = true;
  root.add(bedRug);

  // Colorful Bookshelf
  addBox(root, 3.0, 1.6, 1.1, 0xb45309, -2.7, 0.8, 8.9);
  [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xa855f7].forEach((col, i) => {
    addBox(root, 0.42, 0.72, 0.7, col, -3.7 + i * 0.5, 1.3, 8.8);
  });

  // ================= 8. AR WORKOUT ARENA (BOTTOM-RIGHT) =================
  // Futuristic Wide AR Wall Screen & Motion Camera Bar
  addBox(root, 6.2, 2.8, 0.45, 0x0f172a, 7.1, 1.5, 1.0, { metalness: 0.5, roughness: 0.3 });
  addBox(root, 5.6, 2.1, 0.5, 0x312e81, 7.1, 1.6, 1.03, {
    emissive: 0x06b6d4,
    emissiveIntensity: 0.55,
    roughness: 0.15,
  });
  // Glowing camera sensor lens
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.25, 16),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1 })
  );
  camLens.rotation.x = Math.PI / 2;
  camLens.position.set(7.1, 2.9, 1.2);
  root.add(camLens);

  // Glowing Neon AR Fitness Mat + Rotating Holographic Rings
  addBox(root, 6.2, 0.07, 4.2, 0x1e293b, 6.8, 0.04, 5.4, {
    emissive: 0x312e81,
    emissiveIntensity: 0.4,
    castShadow: false,
  });
  const matBorder = new THREE.Mesh(
    new THREE.RingGeometry(2.15, 2.35, 40),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  matBorder.rotation.x = -Math.PI / 2;
  matBorder.position.set(6.8, 0.09, 5.4);
  root.add(matBorder);

  [1.4, 2.0].forEach((rad, i) => {
    const holo = new THREE.Mesh(
      new THREE.TorusGeometry(rad, 0.055, 8, 36),
      new THREE.MeshBasicMaterial({
        color: i === 0 ? 0x22d3ee : 0xa855f7,
        transparent: true,
        opacity: 0.72,
      })
    );
    holo.rotation.x = Math.PI / 2;
    holo.position.set(6.8, 0.25 + i * 0.28, 5.4);
    holo.userData = { baseY: holo.position.y, speed: i === 0 ? 1.4 : -1.1 };
    root.add(holo);
    animated.holoRings.push(holo);
  });

  // Cozy Pink Beanbag
  const beanbag = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.85 })
  );
  beanbag.scale.set(1, 0.65, 1);
  beanbag.position.set(11.5, 0.55, 2.2);
  beanbag.castShadow = true;
  root.add(beanbag);

  // Trophy Shelf with 3 Golden Cups
  addBox(root, 3.0, 1.3, 1.0, 0x1e293b, 3.0, 0.65, 8.9);
  [2.1, 3.0, 3.9].forEach((tx) => {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.12, 0.48, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 })
    );
    cup.position.set(tx, 1.54, 8.9);
    cup.castShadow = true;
    root.add(cup);
  });

  // Fitness Dumbbell & Water Rack
  addBox(root, 3.2, 1.1, 1.0, 0x1e293b, 10.6, 0.55, 8.9);
  [9.6, 10.6].forEach((dx) => {
    addBox(root, 0.7, 0.14, 0.14, 0x38bdf8, dx, 1.25, 8.9);
    [-0.35, 0.35].forEach((off) => {
      const weight = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 0.18, 12),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, metalness: 0.5 })
      );
      weight.rotation.z = Math.PI / 2;
      weight.position.set(dx + off, 1.25, 8.9);
      root.add(weight);
    });
  });

  // ================= 9. INTERACTIVE STATION PORTALS & SIGNPOSTS =================
  STATIONS_3D.filter((s) => !s.optional).forEach((s) => {
    const group = new THREE.Group();
    group.position.set(s.x, 0.08, s.z);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.22, 32),
      new THREE.MeshBasicMaterial({
        color: s.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(0.9, 28),
      new THREE.MeshBasicMaterial({
        color: s.color,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      })
    );
    disc.rotation.x = -Math.PI / 2;
    group.add(disc);

    // Tall golden spotlight beam (hidden unless highlighted during Labib tutorial)
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(1.3, 1.5, 6, 24, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 3;
    beam.visible = false;
    group.add(beam);

    // Floating crisp room label
    const label = createLabelSprite(`${s.icon} ${s.name}`, s.hex);
    label.position.set(0, 2.35, 0);
    group.add(label);

    root.add(group);
    animated.stationBeacons[s.id] = { group, ring, beam, label };
  });

  // ================= 10. 3D DOCTOR GIFT CHEST (CENTER FOYER) =================
  const giftGroup = new THREE.Group();
  giftGroup.position.set(0, 0.55, -2.4);
  addBox(giftGroup, 1.15, 0.95, 1.15, 0xf59e0b, 0, 0, 0, { roughness: 0.3 });
  addBox(giftGroup, 1.22, 0.25, 1.22, 0xfacc15, 0, 0.45, 0, { roughness: 0.25 });
  addBox(giftGroup, 0.22, 1.05, 1.24, 0xef4444, 0, 0.05, 0);
  addBox(giftGroup, 1.24, 1.05, 0.22, 0xef4444, 0, 0.05, 0);
  const giftLabel = createLabelSprite('🎁 Doctor Gift!', '#facc15');
  giftLabel.position.set(0, 1.45, 0);
  giftGroup.add(giftLabel);
  giftGroup.visible = false;
  root.add(giftGroup);
  animated.giftGroup = giftGroup;

  return { root, animated };
}