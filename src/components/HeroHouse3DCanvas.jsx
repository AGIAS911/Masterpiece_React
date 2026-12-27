import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, LocateFixed, ZoomIn, ZoomOut } from 'lucide-react';
import {
  COLLIDERS_3D,
  HOUSE_BOUNDS,
  STATIONS_3D,
  buildHeroMansion3D,
} from '../game/house3DBuilder';

function getQuadrant(x, z) {
  if (Math.abs(x) < 4.0 && Math.abs(z) < 3.6) return 'center';
  if (x <= 0 && z <= 0) return 'kitchen';
  if (x > 0 && z <= 0) return 'clinic';
  if (x <= 0 && z > 0) return 'bedroom';
  return 'playroom';
}

function hitsCollider(x, z, radius = 0.58) {
  if (
    x < HOUSE_BOUNDS.minX ||
    x > HOUSE_BOUNDS.maxX ||
    z < HOUSE_BOUNDS.minZ ||
    z > HOUSE_BOUNDS.maxZ
  ) {
    return true;
  }

  for (const c of COLLIDERS_3D) {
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

function createNameplateTexture(name) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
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

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFallbackHeroTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 224;
  const ctx = canvas.getContext('2d');
  ctx.font = '140px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦸', 96, 122);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const HeroHouse3DCanvas = forwardRef(function HeroHouse3DCanvas(
  {
    spriteUrl,
    heroName = 'Hero',
    inputLocked = false,
    highlightedRoom = null,
    giftsCount = 0,
    onNearbyStation,
    onOpenStation,
  },
  ref
) {
  const mountRef = useRef(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [overviewMode, setOverviewMode] = useState(false);
  const [heroMapPos, setHeroMapPos] = useState({ x: 50, y: 56 });

  const stateRef = useRef({
    inputLocked,
    highlightedRoom,
    giftsCount,
    zoomLevel: 1,
    overviewMode: false,
    heroPos: new THREE.Vector3(0, 0, 1.8),
    facing: 1,
    waypoints: [],
    pendingStation: null,
    nearbyId: null,
    heroMaterial: null,
    animated: null,
    onNearbyStation,
    onOpenStation,
  });

  stateRef.current.inputLocked = inputLocked;
  stateRef.current.highlightedRoom = highlightedRoom;
  stateRef.current.giftsCount = giftsCount;
  stateRef.current.zoomLevel = zoomLevel;
  stateRef.current.overviewMode = overviewMode;
  stateRef.current.onNearbyStation = onNearbyStation;
  stateRef.current.onOpenStation = onOpenStation;

  const setSmartPath = (targetX, targetZ, station = null) => {
    const s = stateRef.current;
    const fromQ = getQuadrant(s.heroPos.x, s.heroPos.z);
    const toQ = getQuadrant(targetX, targetZ);

    const queue = [];
    if (fromQ !== toQ && fromQ !== 'center' && toQ !== 'center') {
      queue.push({ x: 0, z: 0 });
    }
    queue.push({ x: targetX, z: targetZ });

    s.waypoints = queue;
    s.pendingStation = station;
  };

  useImperativeHandle(ref, () => ({
    walkToStation(stationId) {
      if (stateRef.current.inputLocked) return;
      const st = STATIONS_3D.find((item) => item.id === stationId);
      if (st) {
        setOverviewMode(false);
        setSmartPath(st.x, st.z, st);
      }
    },
  }));

  // Update Hero texture dynamically whenever spriteUrl changes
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
    scene.background = new THREE.Color(0xbae6fd);
    scene.fog = new THREE.Fog(0xbae6fd, 34, 66);

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 580;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    camera.position.set(0, 14.5, 16.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const { animated } = buildHeroMansion3D(scene);
    stateRef.current.animated = animated;

    // === HERO GROUP (HD-2D Paper Mario Style in 3D Space) ===
    const heroGroup = new THREE.Group();
    heroGroup.position.copy(stateRef.current.heroPos);
    scene.add(heroGroup);

    const heroShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34 })
    );
    heroShadow.rotation.x = -Math.PI / 2;
    heroShadow.position.y = 0.06;
    heroGroup.add(heroShadow);

    const heroAura = new THREE.Mesh(
      new THREE.RingGeometry(0.78, 0.94, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
    );
    heroAura.rotation.x = -Math.PI / 2;
    heroAura.position.y = 0.07;
    heroGroup.add(heroAura);

    const heroMat = new THREE.MeshBasicMaterial({
      map: createFallbackHeroTexture(),
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });
    stateRef.current.heroMaterial = heroMat;

    const heroPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.75), heroMat);
    heroPlane.position.y = 1.42;
    heroPlane.rotation.x = -0.32;
    heroGroup.add(heroPlane);

    const nameSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: createNameplateTexture(heroName), transparent: true, depthTest: false })
    );
    nameSprite.scale.set(2.4, 0.6, 1);
    nameSprite.position.set(0, 3.05, 0);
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

    // === LABIB FLOATING COMPANION BOT ===
    const labibGroup = new THREE.Group();
    labibGroup.position.set(-1.5, 1.5, 2.4);
    const labibBody = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 16, 16),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.4,
        roughness: 0.25,
      })
    );
    const labibVisor = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.2, 0.22),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    labibVisor.position.set(0, 0.04, 0.28);
    const labibHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    labibHalo.rotation.x = Math.PI / 2;
    labibHalo.position.y = 0.45;
    labibGroup.add(labibBody, labibVisor, labibHalo);
    scene.add(labibGroup);

    // === CLICK RIPPLE RING ===
    const ripple = new THREE.Mesh(
      new THREE.RingGeometry(0.35, 0.55, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.1;
    scene.add(ripple);
    let rippleLife = 0;

    // === FOOTSTEP DUST POOL ===
    const dustParticles = [];
    const dustGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const spawnDust = (x, z) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.7 });
      const p = new THREE.Mesh(dustGeo, mat);
      p.position.set(x + (Math.random() - 0.5) * 0.4, 0.16, z + (Math.random() - 0.5) * 0.4);
      scene.add(p);
      dustParticles.push({ mesh: p, life: 0.45 });
    };

    // === INPUTS (Keyboard + Raycast Click/Tap) ===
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
        const st = STATIONS_3D.find((item) => item.id === stateRef.current.nearbyId);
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

      const tx = THREE.MathUtils.clamp(hit.x, HOUSE_BOUNDS.minX + 0.3, HOUSE_BOUNDS.maxX - 0.3);
      const tz = THREE.MathUtils.clamp(hit.z, HOUSE_BOUNDS.minZ + 0.3, HOUSE_BOUNDS.maxZ - 0.3);

      const activeStations = STATIONS_3D.filter(
        (s) => !s.optional || stateRef.current.giftsCount > 0
      );
      const clickedStation = activeStations.find(
        (s) => Math.hypot(s.x - tx, s.z - tz) < 2.2
      );

      if (clickedStation) {
        setSmartPath(clickedStation.x, clickedStation.z, clickedStation);
        ripple.position.set(clickedStation.x, 0.12, clickedStation.z);
      } else {
        setSmartPath(tx, tz, null);
        ripple.position.set(tx, 0.12, tz);
      }

      rippleLife = 0.5;
      ripple.scale.setScalar(0.6);
      ripple.material.opacity = 0.95;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    const resizeObserver = new ResizeObserver(() => {
      const nw = container.clientWidth || 960;
      const nh = container.clientHeight || 580;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    resizeObserver.observe(container);

    // === MAIN ANIMATION LOOP ===
    let rafId = null;
    let lastTime = performance.now();
    let walkPhase = 0;
    let dustTimer = 0;
    let ecgOffset = 0;
    let minimapTick = 0;
    const lookTarget = new THREE.Vector3(0, 0.8, 1.5);

    const animate = (now) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = stateRef.current;

      // 1. Hero Movement
      let vx = 0;
      let vz = 0;
      const moveSpeed = 7.4;

      if (!s.inputLocked) {
        if (keys.left) vx -= 1;
        if (keys.right) vx += 1;
        if (keys.up) vz -= 1;
        if (keys.down) vz += 1;

        if (vx !== 0 || vz !== 0) {
          s.waypoints = [];
          s.pendingStation = null;
          const len = Math.hypot(vx, vz);
          vx = (vx / len) * moveSpeed;
          vz = (vz / len) * moveSpeed;
        } else if (s.waypoints.length > 0) {
          const wp = s.waypoints[0];
          const dx = wp.x - s.heroPos.x;
          const dz = wp.z - s.heroPos.z;
          const dist = Math.hypot(dx, dz);

          if (dist < 0.42) {
            s.waypoints.shift();
            if (s.waypoints.length === 0 && s.pendingStation) {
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
        s.waypoints = [];
      }

      const nextX = s.heroPos.x + vx * dt;
      const nextZ = s.heroPos.z + vz * dt;
      if (!hitsCollider(nextX, s.heroPos.z)) s.heroPos.x = nextX;
      if (!hitsCollider(s.heroPos.x, nextZ)) s.heroPos.z = nextZ;

      const isMoving = Math.abs(vx) > 0.1 || Math.abs(vz) > 0.1;
      if (vx > 0.2) s.facing = 1;
      if (vx < -0.2) s.facing = -1;

      heroGroup.position.set(s.heroPos.x, 0, s.heroPos.z);

      if (isMoving) {
        walkPhase += dt * 13;
        const bob = Math.abs(Math.sin(walkPhase)) * 0.24;
        heroPlane.position.y = 1.42 + bob;
        heroPlane.rotation.z = Math.sin(walkPhase) * 0.06;
        heroPlane.scale.x = s.facing;
        heroShadow.scale.setScalar(1 - bob * 0.3);

        dustTimer -= dt;
        if (dustTimer <= 0) {
          spawnDust(s.heroPos.x, s.heroPos.z);
          dustTimer = 0.16;
        }
      } else {
        const breathe = Math.sin(now * 0.004) * 0.05;
        heroPlane.position.y = 1.42 + breathe;
        heroPlane.rotation.z = 0;
        heroPlane.scale.x = s.facing;
        heroShadow.scale.setScalar(1);
      }

      // 2. Labib Companion smoothly follows behind hero
      const targetLabibX = s.heroPos.x - s.facing * 1.45;
      const targetLabibZ = s.heroPos.z + 0.8;
      labibGroup.position.x += (targetLabibX - labibGroup.position.x) * Math.min(1, dt * 4.5);
      labibGroup.position.z += (targetLabibZ - labibGroup.position.z) * Math.min(1, dt * 4.5);
      labibGroup.position.y = 1.65 + Math.sin(now * 0.005) * 0.22;
      labibGroup.rotation.y += dt * 1.2;

      // 3. Dust & Click Ripple animation
      if (rippleLife > 0) {
        rippleLife = Math.max(0, rippleLife - dt);
        ripple.scale.addScalar(dt * 2.8);
        ripple.material.opacity = rippleLife * 1.9;
      }

      for (let i = dustParticles.length - 1; i >= 0; i--) {
        const p = dustParticles[i];
        p.life -= dt;
        p.mesh.position.y += dt * 0.8;
        p.mesh.scale.addScalar(dt * 1.2);
        p.mesh.material.opacity = Math.max(0, p.life * 1.5);
        if (p.life <= 0) {
          scene.remove(p.mesh);
          p.mesh.material.dispose();
          dustParticles.splice(i, 1);
        }
      }

      // 4. Environment Animations (Trees, Clouds, Holo Rings, Mirror Sparkles, ECG, Gift)
      animated.trees.forEach((crown, idx) => {
        crown.rotation.z = Math.sin(now * 0.0014 + idx) * 0.04;
      });
      animated.clouds.forEach((cloud, idx) => {
        cloud.position.x += dt * (0.45 + idx * 0.1);
        if (cloud.position.x > 30) cloud.position.x = -30;
      });
      animated.holoRings.forEach((ring) => {
        ring.rotation.z += dt * ring.userData.speed;
        ring.position.y = ring.userData.baseY + Math.sin(now * 0.003 + ring.userData.speed) * 0.14;
      });
      animated.sparkles.forEach((sp) => {
        sp.rotation.y += dt * 2.2;
        sp.position.y = sp.userData.baseY + Math.sin(now * 0.004 + sp.userData.phase) * 0.22;
      });

      // Station beacon pulse & Labib tutorial spotlight
      Object.entries(animated.stationBeacons).forEach(([id, b]) => {
        const pulse = 1 + Math.sin(now * 0.004) * 0.08;
        b.ring.scale.setScalar(pulse);
        b.beam.visible = s.highlightedRoom === id;
      });

      // Gift chest visibility & bounce
      if (animated.giftGroup) {
        animated.giftGroup.visible = s.giftsCount > 0;
        if (s.giftsCount > 0) {
          animated.giftGroup.position.y = 0.58 + Math.abs(Math.sin(now * 0.005)) * 0.25;
          animated.giftGroup.rotation.y = Math.sin(now * 0.003) * 0.35;
        }
      }

      // Live ECG waveform on clinic monitor
      if (animated.ecgCtx && animated.ecgTexture) {
        ecgOffset = (ecgOffset + dt * 75) % 120;
        const ctx = animated.ecgCtx;
        ctx.fillStyle = '#07131d';
        ctx.fillRect(0, 0, 256, 128);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.18)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < 256; gx += 32) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, 128);
          ctx.stroke();
        }
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let px = 0; px <= 256; px += 4) {
          const phase = (px + ecgOffset) % 80;
          let py = 68;
          if (phase > 24 && phase < 32) py = 26;
          else if (phase >= 32 && phase < 40) py = 104;
          else if (phase >= 40 && phase < 48) py = 54;
          if (px === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
        animated.ecgTexture.needsUpdate = true;
      }

      // 5. Proximity check to open stations
      const activeStations = STATIONS_3D.filter((st) => !st.optional || s.giftsCount > 0);
      const closest =
        activeStations.find((st) => Math.hypot(st.x - s.heroPos.x, st.z - s.heroPos.z) < 2.55) ||
        null;
      const nextNearbyId = closest?.id || null;
      if (nextNearbyId !== s.nearbyId) {
        s.nearbyId = nextNearbyId;
        s.onNearbyStation?.(closest);
      }

      // 6. Smooth Smart Camera (Follow Hero / Tutorial Focus / Full House Overview)
      let desiredCamX = s.heroPos.x * 0.72;
      let desiredCamY = 14.2 / s.zoomLevel;
      let desiredCamZ = s.heroPos.z * 0.65 + 14.8 / s.zoomLevel;
      let desiredLookX = s.heroPos.x * 0.85;
      let desiredLookZ = s.heroPos.z * 0.85;

      if (s.highlightedRoom) {
        const hl = STATIONS_3D.find((st) => st.id === s.highlightedRoom);
        if (hl) {
          desiredCamX = hl.x * 0.85;
          desiredCamY = 11.5;
          desiredCamZ = hl.z + 11.2;
          desiredLookX = hl.x;
          desiredLookZ = hl.z;
        }
      } else if (s.overviewMode) {
        desiredCamX = 0;
        desiredCamY = 23.5;
        desiredCamZ = 22.0;
        desiredLookX = 0;
        desiredLookZ = 0.5;
      }

      camera.position.x += (desiredCamX - camera.position.x) * Math.min(1, dt * 5);
      camera.position.y += (desiredCamY - camera.position.y) * Math.min(1, dt * 5);
      camera.position.z += (desiredCamZ - camera.position.z) * Math.min(1, dt * 5);
      lookTarget.x += (desiredLookX - lookTarget.x) * Math.min(1, dt * 6);
      lookTarget.z += (desiredLookZ - lookTarget.z) * Math.min(1, dt * 6);
      camera.lookAt(lookTarget);

      // Update Minimap dot periodically
      minimapTick += dt;
      if (minimapTick > 0.12) {
        minimapTick = 0;
        setHeroMapPos({
          x: ((s.heroPos.x + 13) / 26) * 100,
          y: ((s.heroPos.z + 10) / 20) * 100,
        });
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [heroName]);

  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-[2rem] border-4 border-white/95 bg-sky-200 shadow-[0_24px_60px_rgba(30,27,75,0.28)] ring-1 ring-indigo-200 sm:h-[620px]">
      {/* WebGL 3D World */}
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      {/* Top-Left Camera Controls */}
      <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-2xl border border-white/30 bg-slate-900/75 p-1.5 text-white shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => setOverviewMode((v) => !v)}
          title={overviewMode ? 'Follow Hero' : 'Full Mansion View'}
          className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
            overviewMode ? 'bg-cyan-500 text-slate-950' : 'bg-white/10 hover:bg-white/20'
          }`}
        >
          {overviewMode ? <LocateFixed className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">{overviewMode ? 'Follow Hero' : 'Full House'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setOverviewMode(false);
            setZoomLevel((z) => Math.min(1.4, Number((z + 0.15).toFixed(2))));
          }}
          title="Zoom In"
          className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 transition hover:bg-white/20"
        >
          <ZoomIn className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => {
            setOverviewMode(false);
            setZoomLevel((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))));
          }}
          title="Zoom Out"
          className="flex h-7 w-7 items-center justify-center rounded-xl bg-white/10 transition hover:bg-white/20"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
      </div>

      {/* Top-Right Live Mansion Minimap */}
      <div className="pointer-events-none absolute right-3 top-3 z-10 hidden h-24 w-32 overflow-hidden rounded-2xl border-2 border-white/50 bg-slate-950/75 p-1.5 shadow-lg backdrop-blur-md sm:block">
        <div className="relative grid h-full w-full grid-cols-2 grid-rows-2 gap-1 rounded-xl">
          <div className="rounded bg-amber-400/35" />
          <div className="rounded bg-emerald-400/35" />
          <div className="rounded bg-pink-400/35" />
          <div className="rounded bg-cyan-400/35" />

          {/* Moving Hero Dot */}
          <div
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-amber-400 shadow-[0_0_8px_#facc15]"
            style={{ left: `${heroMapPos.x}%`, top: `${heroMapPos.y}%` }}
          />
        </div>
      </div>

      {/* Bottom-Left Controls Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden rounded-xl bg-slate-900/65 px-3 py-1.5 text-[11px] font-bold text-white/90 backdrop-blur-md sm:block">
        Click floor to walk &middot; WASD / Arrows &middot; Press E near a room
      </div>
    </div>
  );
});

export default HeroHouse3DCanvas;