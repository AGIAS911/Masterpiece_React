import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, LocateFixed, ZoomIn, ZoomOut } from 'lucide-react';
import { buildCompanion3D, disposeGroupResources } from '../game/companion3DBuilder';

export const SCHOOL_STATIONS = [
  { id: 'board', name: 'Smart Video Board', label: 'Watch Lessons', icon: '📺', x: 0, z: -4.2, color: 0x10b981, hex: '#10b981' },
  { id: 'quiz', name: 'Quiz Podium', label: 'Take Quiz & Win XP', icon: '📝', x: 4.8, z: -3.8, color: 0xf59e0b, hex: '#f59e0b' },
  { id: 'books', name: 'Hero Library', label: 'All Lessons', icon: '📚', x: -5.4, z: -3.6, color: 0x6366f1, hex: '#6366f1' },
  { id: 'exit', name: 'Mansion Door', label: 'Back Home', icon: '🏠', x: 0, z: 5.8, color: 0x38bdf8, hex: '#38bdf8' },
];

const SCHOOL_BOUNDS = { minX: -8.6, maxX: 8.6, minZ: -5.8, maxZ: 6.2 };

const DESK_COLLIDERS = [
  { minX: -5.8, maxX: -2.4, minZ: -1.4, maxZ: 0.4 },
  { minX: 2.4, maxX: 5.8, minZ: -1.4, maxZ: 0.4 },
  { minX: -5.8, maxX: -2.4, minZ: 1.8, maxZ: 3.6 },
  { minX: 2.4, maxX: 5.8, minZ: 1.8, maxZ: 3.6 },
];

function hitsSchoolCollider(x, z, radius = 0.55) {
  if (
    x < SCHOOL_BOUNDS.minX ||
    x > SCHOOL_BOUNDS.maxX ||
    z < SCHOOL_BOUNDS.minZ ||
    z > SCHOOL_BOUNDS.maxZ
  ) {
    return true;
  }

  for (const c of DESK_COLLIDERS) {
    if (
      x + radius > c.minX &&
      x - radius < c.maxX &&
      z + radius > c.minZ &&
      z - radius < c.maxZ
    ) {
      return true;
    }
  }
  return false;
}

function makeCanvasTexture(w, h, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createNameplateTexture(name) {
  return makeCanvasTexture(256, 64, (ctx) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(14, 12, 228, 40, 20);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 128, 33);
  });
}

function createLabelSprite(text, accentHex) {
  const tex = makeCanvasTexture(320, 84, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
    ctx.beginPath();
    ctx.roundRect(10, 14, w - 20, h - 28, 28);
    ctx.fill();
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1);
  });
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false })
  );
  sprite.scale.set(3.4, 0.9, 1);
  return sprite;
}

function createChalkboardTexture(completedCount, totalCount) {
  return makeCanvasTexture(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0f3d2e';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, w - 24, h - 24);

    ctx.fillStyle = '#fde047';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TAWAZUN ACADEMY', w / 2, 74);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('Diabetes Super Hero Classroom', w / 2, 118);

    ctx.fillStyle = '#34d399';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(`Lessons Completed: ${completedCount} / ${totalCount}`, w / 2, 174);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText('Watch Video  ->  Solve Quiz  ->  Win XP!', w / 2, 218);
  });
}

function addBox(parent, w, h, d, color, x, y, z, opts = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness ?? 0.55,
      metalness: opts.metalness ?? 0.08,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0,
    })
  );
  mesh.position.set(x, y, z);
  mesh.castShadow = opts.castShadow ?? true;
  mesh.receiveShadow = opts.receiveShadow ?? true;
  parent.add(mesh);
  return mesh;
}

const SchoolClassroom3DCanvas = forwardRef(function SchoolClassroom3DCanvas(
  {
    spriteUrl,
    heroName = 'Hero',
    companionId = 'labib_bot',
    completedCount = 0,
    totalLessons = 5,
    inputLocked = false,
    onNearbyStation,
    onOpenStation,
  },
  ref
) {
  const mountRef = useRef(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [overviewMode, setOverviewMode] = useState(false);

  const stateRef = useRef({
    inputLocked,
    companionId,
    zoomLevel: 1,
    overviewMode: false,
    heroPos: new THREE.Vector3(0, 0, 3.4),
    facing: 1,
    targetPos: null,
    pendingStation: null,
    nearbyId: null,
    heroMaterial: null,
    boardMaterial: null,
    companionRoot: null,
    companionMeshGroup: null,
    companionAnimator: null,
    onNearbyStation,
    onOpenStation,
  });

  stateRef.current.inputLocked = inputLocked;
  stateRef.current.companionId = companionId;
  stateRef.current.zoomLevel = zoomLevel;
  stateRef.current.overviewMode = overviewMode;
  stateRef.current.onNearbyStation = onNearbyStation;
  stateRef.current.onOpenStation = onOpenStation;

  const swapCompanion = (key) => {
    const s = stateRef.current;
    if (!s.companionRoot) return;
    if (s.companionMeshGroup) {
      s.companionRoot.remove(s.companionMeshGroup);
      disposeGroupResources(s.companionMeshGroup);
      s.companionMeshGroup = null;
    }
    const built = buildCompanion3D(key || 'labib_bot');
    s.companionMeshGroup = built.group;
    s.companionAnimator = built.animate;
    s.companionRoot.add(built.group);
  };

  useImperativeHandle(ref, () => ({
    walkToStation(stationId) {
      if (stateRef.current.inputLocked) return;
      const st = SCHOOL_STATIONS.find((item) => item.id === stationId);
      if (st) {
        setOverviewMode(false);
        stateRef.current.targetPos = { x: st.x, z: st.z };
        stateRef.current.pendingStation = st;
      }
    },
  }));

  useEffect(() => {
    swapCompanion(companionId);
  }, [companionId]);

  useEffect(() => {
    if (!stateRef.current.boardMaterial) return;
    const oldMap = stateRef.current.boardMaterial.map;
    stateRef.current.boardMaterial.map = createChalkboardTexture(completedCount, totalLessons);
    stateRef.current.boardMaterial.needsUpdate = true;
    oldMap?.dispose();
  }, [completedCount, totalLessons]);

  useEffect(() => {
    if (!spriteUrl || !stateRef.current.heroMaterial) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!stateRef.current.heroMaterial) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      stateRef.current.heroMaterial.map = tex;
      stateRef.current.heroMaterial.needsUpdate = true;
    };
    img.src = spriteUrl;
  }, [spriteUrl]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc7d2fe);
    scene.fog = new THREE.Fog(0xc7d2fe, 28, 54);

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 480;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 12.5, 14.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xfef9c3, 0x93c5fd, 0.95));
    const sun = new THREE.DirectionalLight(0xfffbeb, 1.25);
    sun.position.set(12, 22, 14);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    scene.add(sun);

    const floorTex = makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e7c697';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.fillStyle = (y / 32) % 2 === 0 ? '#edd0a6' : '#dfba86';
        ctx.fillRect(0, y, w, 30);
        ctx.fillStyle = 'rgba(120,53,15,0.18)';
        ctx.fillRect(0, y + 30, w, 2);
      }
    });
    floorTex.wrapS = THREE.RepeatWrapping;
    floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(5, 4);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(19, 14),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.78 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const aisleCarpet = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 11.4),
      new THREE.MeshStandardMaterial({ color: 0x4f46e5, roughness: 0.9 })
    );
    aisleCarpet.rotation.x = -Math.PI / 2;
    aisleCarpet.position.set(0, 0.02, 0.4);
    scene.add(aisleCarpet);

    addBox(scene, 19.4, 4.2, 0.45, 0xfef3c7, 0, 2.1, -7.1);
    addBox(scene, 19.6, 0.25, 0.6, 0x312e81, 0, 4.25, -7.1);
    addBox(scene, 0.45, 4.2, 14.4, 0xfdf6e3, -9.55, 2.1, 0);
    addBox(scene, 0.45, 4.2, 14.4, 0xfdf6e3, 9.55, 2.1, 0);
    addBox(scene, 7.2, 0.6, 0.4, 0xe2e8f0, -5.9, 0.3, 7.1);
    addBox(scene, 7.2, 0.6, 0.4, 0xe2e8f0, 5.9, 0.3, 7.1);

    [-3.2, 2.2].forEach((wz) => {
      addBox(scene, 0.25, 1.8, 2.8, 0x7dd3fc, -9.3, 2.3, wz, {
        emissive: 0x38bdf8,
        emissiveIntensity: 0.45,
        castShadow: false,
      });
    });

    addBox(scene, 8.6, 3.1, 0.24, 0x78350f, 0, 2.35, -6.78);
    const boardMat = new THREE.MeshBasicMaterial({
      map: createChalkboardTexture(completedCount, totalLessons),
    });
    stateRef.current.boardMaterial = boardMat;
    const boardScreen = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 2.65), boardMat);
    boardScreen.position.set(0, 2.35, -6.64);
    scene.add(boardScreen);

    addBox(scene, 2.6, 1.15, 1.3, 0x92400e, 5.8, 0.58, -5.4);
    addBox(scene, 2.75, 0.12, 1.42, 0xb45309, 5.8, 1.18, -5.4);
    const apple = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 })
    );
    apple.position.set(5.2, 1.4, -5.2);
    scene.add(apple);

    addBox(scene, 2.8, 2.5, 0.9, 0x78350f, -6.4, 1.25, -6.2);
    [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7].forEach((col, idx) => {
      addBox(scene, 0.38, 0.72, 0.6, col, -7.25 + idx * 0.42, 1.95, -6.1);
      addBox(scene, 0.38, 0.72, 0.6, col, -7.25 + idx * 0.42, 1.0, -6.1);
    });

    const deskCoords = [
      [-4.1, -0.5],
      [4.1, -0.5],
      [-4.1, 2.7],
      [4.1, 2.7],
    ];
    deskCoords.forEach(([dx, dz]) => {
      addBox(scene, 3.2, 0.14, 1.2, 0xd97706, dx, 0.95, dz);
      addBox(scene, 0.12, 0.95, 0.12, 0x475569, dx - 1.4, 0.48, dz - 0.45);
      addBox(scene, 0.12, 0.95, 0.12, 0x475569, dx + 1.4, 0.48, dz - 0.45);
      addBox(scene, 0.12, 0.95, 0.12, 0x475569, dx - 1.4, 0.48, dz + 0.45);
      addBox(scene, 0.12, 0.95, 0.12, 0x475569, dx + 1.4, 0.48, dz + 0.45);
      addBox(scene, 0.9, 0.12, 0.55, 0x38bdf8, dx - 0.75, 1.05, dz, { castShadow: false });
      addBox(scene, 0.8, 0.12, 0.8, 0x334155, dx - 0.8, 0.52, dz + 0.95);
      addBox(scene, 0.8, 0.12, 0.8, 0x334155, dx + 0.8, 0.52, dz + 0.95);
    });

    const beaconRings = [];
    SCHOOL_STATIONS.forEach((st) => {
      const g = new THREE.Group();
      g.position.set(st.x, 0.06, st.z);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.85, 1.15, 32),
        new THREE.MeshBasicMaterial({ color: st.color, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      beaconRings.push(ring);

      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.85, 28),
        new THREE.MeshBasicMaterial({ color: st.color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      disc.rotation.x = -Math.PI / 2;
      g.add(disc);

      const label = createLabelSprite(`${st.icon} ${st.name}`, st.hex);
      label.position.set(0, 2.2, 0);
      g.add(label);

      scene.add(g);
    });

    const heroGroup = new THREE.Group();
    heroGroup.position.copy(stateRef.current.heroPos);
    scene.add(heroGroup);

    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.7, 24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3 })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    heroShadow.position.y = 0.05;
    heroGroup.add(heroShadow);

    const heroMat = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });
    stateRef.current.heroMaterial = heroMat;

    const heroPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.6), heroMat);
    heroPlane.position.y = 1.35;
    heroPlane.rotation.x = -0.3;
    heroGroup.add(heroPlane);

    const nameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: createNameplateTexture(heroName), transparent: true, depthTest: false })
    );
    nameSprite.scale.set(2.3, 0.56, 1);
    nameSprite.position.set(0, 2.9, 0);
    heroGroup.add(nameSprite);

    if (spriteUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const tex = new THREE.Texture(img);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.needsUpdate = true;
        heroMat.map = tex;
        heroMat.needsUpdate = true;
      };
      img.src = spriteUrl;
    }

    const companionRoot = new THREE.Group();
    companionRoot.position.set(-1.5, 1.65, 4.0);
    scene.add(companionRoot);
    stateRef.current.companionRoot = companionRoot;
    swapCompanion(stateRef.current.companionId);

    const keys = { up: false, down: false, left: false, right: false };
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (stateRef.current.inputLocked) return;

      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') keys.up = true;
      if (k === 'arrowdown' || k === 's') keys.down = true;
      if (k === 'arrowleft' || k === 'a') keys.left = true;
      if (k === 'arrowright' || k === 'd') keys.right = true;

      if ((k === 'e' || k === ' ' || k === 'enter') && stateRef.current.nearbyId) {
        e.preventDefault();
        const st = SCHOOL_STATIONS.find((item) => item.id === stateRef.current.nearbyId);
        if (st) stateRef.current.onOpenStation?.(st);
      }
    };

    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') keys.up = false;
      if (k === 'arrowdown' || k === 's') keys.down = false;
      if (k === 'arrowleft' || k === 'a') keys.left = false;
      if (k === 'arrowright' || k === 'd') keys.right = false;
    };

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const onPointerDown = (e) => {
      if (stateRef.current.inputLocked) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(groundPlane, hit)) return;

      const tx = THREE.MathUtils.clamp(hit.x, SCHOOL_BOUNDS.minX + 0.3, SCHOOL_BOUNDS.maxX - 0.3);
      const tz = THREE.MathUtils.clamp(hit.z, SCHOOL_BOUNDS.minZ + 0.3, SCHOOL_BOUNDS.maxZ - 0.3);

      const clickedStation = SCHOOL_STATIONS.find((st) => Math.hypot(st.x - tx, st.z - tz) < 2.2);
      if (clickedStation) {
        stateRef.current.targetPos = { x: clickedStation.x, z: clickedStation.z };
        stateRef.current.pendingStation = clickedStation;
      } else {
        stateRef.current.targetPos = { x: tx, z: tz };
        stateRef.current.pendingStation = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 480;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    let rafId = null;
    let lastTime = performance.now();
    let walkPhase = 0;
    const lookTarget = new THREE.Vector3(0, 0.8, 0);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;
      let vx = 0;
      let vz = 0;
      const moveSpeed = 6.8;

      if (!s.inputLocked) {
        if (keys.left) vx -= 1;
        if (keys.right) vx += 1;
        if (keys.up) vz -= 1;
        if (keys.down) vz += 1;

        if (vx !== 0 || vz !== 0) {
          s.targetPos = null;
          s.pendingStation = null;
          const len = Math.hypot(vx, vz);
          vx = (vx / len) * moveSpeed;
          vz = (vz / len) * moveSpeed;
        } else if (s.targetPos) {
          const dx = s.targetPos.x - s.heroPos.x;
          const dz = s.targetPos.z - s.heroPos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.45) {
            s.targetPos = null;
            if (s.pendingStation) {
              const targetSt = s.pendingStation;
              s.pendingStation = null;
              s.onOpenStation?.(targetSt);
            }
          } else {
            vx = (dx / dist) * moveSpeed;
            vz = (dz / dist) * moveSpeed;
          }
        }
      } else {
        keys.up = keys.down = keys.left = keys.right = false;
        s.targetPos = null;
      }

      const nextX = s.heroPos.x + vx * dt;
      const nextZ = s.heroPos.z + vz * dt;
      if (!hitsSchoolCollider(nextX, s.heroPos.z)) s.heroPos.x = nextX;
      if (!hitsSchoolCollider(s.heroPos.x, nextZ)) s.heroPos.z = nextZ;

      const isMoving = Math.abs(vx) > 0.1 || Math.abs(vz) > 0.1;
      if (vx > 0.2) s.facing = 1;
      if (vx < -0.2) s.facing = -1;

      heroGroup.position.set(s.heroPos.x, 0, s.heroPos.z);

      if (isMoving) {
        walkPhase += dt * 13;
        heroPlane.position.y = 1.35 + Math.abs(Math.sin(walkPhase)) * 0.22;
        heroPlane.rotation.z = Math.sin(walkPhase) * 0.05;
        heroPlane.scale.x = s.facing;
      } else {
        heroPlane.position.y = 1.35 + Math.sin(now * 0.004) * 0.05;
        heroPlane.rotation.z = 0;
        heroPlane.scale.x = s.facing;
      }

      const targetCompX = s.heroPos.x - s.facing * 1.45;
      const targetCompZ = s.heroPos.z + 0.85;
      companionRoot.position.x += (targetCompX - companionRoot.position.x) * Math.min(1, dt * 4.5);
      companionRoot.position.z += (targetCompZ - companionRoot.position.z) * Math.min(1, dt * 4.5);
      companionRoot.position.y = 1.65 + Math.sin(now * 0.005) * 0.2;
      if (s.companionAnimator) s.companionAnimator(now, dt);

      const pulse = 1 + Math.sin(now * 0.004) * 0.08;
      beaconRings.forEach((ring) => ring.scale.setScalar(pulse));

      const closest =
        SCHOOL_STATIONS.find((st) => Math.hypot(st.x - s.heroPos.x, st.z - s.heroPos.z) < 2.4) ||
        null;
      const nextId = closest?.id || null;
      if (nextId !== s.nearbyId) {
        s.nearbyId = nextId;
        s.onNearbyStation?.(closest);
      }

      const desiredCamX = s.overviewMode ? 0 : s.heroPos.x * 0.55;
      const desiredCamY = s.overviewMode ? 17.5 : 11.8 / s.zoomLevel;
      const desiredCamZ = s.overviewMode ? 16.5 : s.heroPos.z * 0.45 + 12.2 / s.zoomLevel;
      const desiredLookX = s.overviewMode ? 0 : s.heroPos.x * 0.7;
      const desiredLookZ = s.overviewMode ? -0.5 : s.heroPos.z * 0.65 - 0.8;

      camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 5);
      camera.position.y += (desiredCamY - camera.position.y) * Math.min(1, dt * 5);
      camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 5);
      lookTarget.x += (desiredLookX - lookTarget.x) * Math.min(1, dt * 6);
      lookTarget.z += (desiredLookZ - lookTarget.z) * Math.min(1, dt * 6);
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      disposeGroupResources(stateRef.current.companionMeshGroup);
      stateRef.current.companionRoot = null;
      stateRef.current.companionMeshGroup = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [heroName]);

  return (
    <div className="relative h-[430px] w-full overflow-hidden rounded-[2rem] border-4 border-white/95 bg-indigo-100 shadow-[0_24px_60px_rgba(30,27,75,0.22)] ring-1 ring-indigo-200 sm:h-[490px]">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-2xl border border-white/30 bg-slate-900/75 p-1.5 text-white shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setOverviewMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
            overviewMode ? 'bg-cyan-500 text-slate-950' : 'bg-white/10 hover:bg-white/20'
          }`}
        >
          {overviewMode ? <LocateFixed className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{overviewMode ? 'Follow Hero' : 'Full Classroom'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setOverviewMode(false);
            setZoomLevel((z) => Math.min(1.35, Number((z + 0.15).toFixed(2))));
          }}
          className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setOverviewMode(false);
            setZoomLevel((z) => Math.max(0.8, Number((z - 0.15).toFixed(2))));
          }}
          className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden rounded-xl bg-slate-900/65 px-3 py-1.5 text-[11px] font-bold text-white/90 backdrop-blur-md sm:block">
        Walk to Smart Board or Quiz Podium &middot; Click floor or use WASD / Arrows
      </div>
    </div>
  );
});

export default SchoolClassroom3DCanvas;