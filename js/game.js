import * as THREE from '../vendor/three.module.min.js';
import { createAtelierTextures } from './textures.js';
import { createAtelierWorld, SEAL_PRESETS } from './atelier.js';
import { AtelierAudio } from './audio.js';

// ---------------------------------------------------------------------------
// DOM References
// ---------------------------------------------------------------------------
const canvas = document.getElementById('stage');
const actionPill = document.getElementById('actionPill');
const hintText = document.getElementById('hintText');
const unsealedBanner = document.getElementById('unsealedBanner');
const btnSound = document.getElementById('btnSound');
const btnHaptics = document.getElementById('btnHaptics');
const btnReset = document.getElementById('btnReset');
const btnGild = document.getElementById('btnGild');
const btnStamp = document.getElementById('btnStamp');
const btnShake = document.getElementById('btnShake');
const toolButtons = Array.from(document.querySelectorAll('[data-tool]'));
const sealButtons = Array.from(document.querySelectorAll('[data-seal]'));

// ---------------------------------------------------------------------------
// Renderer, Macro Camera & Scene Setup (Real PCFSoftShadowMap + Filmic Lighting)
// ---------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(37, window.innerWidth / window.innerHeight, 0.1, 45);
function updateCameraFraming() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const aspect = w / Math.max(1, h);
  camera.aspect = aspect;
  // Portrait mobile framing showcases the walnut tray, brass corner brackets & dark studio negative space cleanly!
  if (aspect < 0.56) {
    camera.fov = 42;
    camera.position.set(0, 8.95, 5.65);
    camera.lookAt(0, -0.05, 0.22);
  } else if (aspect < 0.85) {
    camera.fov = 40;
    camera.position.set(0, 7.85, 4.95);
    camera.lookAt(0, -0.05, 0.20);
  } else {
    camera.fov = 36;
    camera.position.set(0, 6.75, 4.25);
    camera.lookAt(0, -0.05, 0.16);
  }
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
updateCameraFraming();
window.addEventListener('resize', updateCameraFraming);

// ---------------------------------------------------------------------------
// Build World, Textures & Tactile ASMR Audio
// ---------------------------------------------------------------------------
const textures = createAtelierTextures(renderer);
const world = createAtelierWorld(scene, textures);
const audio = new AtelierAudio();

// ---------------------------------------------------------------------------
// Game State
// ---------------------------------------------------------------------------
let currentSealIndex = 0;
let currentTool = 'hands'; // 'hands' | 'slice' | 'peel' | 'brush'
let sealData = null;
let relicUnsealed = false;
let relicRevealProgress = 0;
let pillTimer = 0;

// Tray spring shake & camera micro-shake
let trayShake = 0;
let trayShakePhase = 0;

// 3D Brass Stamp Slam State Machine
const stampAnim = {
  active: false,
  t: 0,
  impacted: false,
};

// Interactive 3D Blade/Brush Glint Cursor Ring on Paper Plane
const cursorRing = new THREE.Mesh(
  new THREE.RingGeometry(0.14, 0.21, 28),
  new THREE.MeshBasicMaterial({
    color: 0xf7d27c,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
cursorRing.rotation.x = -Math.PI / 2;
cursorRing.position.y = 0.50;
world.trayGroup.add(cursorRing);

// ---------------------------------------------------------------------------
// UI Feedback Helpers
// ---------------------------------------------------------------------------
const TOOL_HINTS = {
  hands: 'Tap: crack  ·  Hold: squish  ·  Swipe: tear',
  slice: 'Swipe across wax to carve a clean gilded slice',
  peel: 'Tap or drag to lift hammered gold leaf off the wax',
  brush: 'Sweep shards & pearls aside to uncover 2027',
};

function showActionBadge(label, duration = 1.35) {
  actionPill.textContent = label;
  actionPill.classList.add('visible');
  hintText.classList.add('hidden');
  pillTimer = duration;
}

function setTool(tool) {
  currentTool = tool;
  toolButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
  hintText.textContent = TOOL_HINTS[tool] || TOOL_HINTS.hands;
  audio.ensureContext();
}

function loadSeal(index, announce = true) {
  currentSealIndex = index;
  sealData = world.buildSeal(index);
  relicUnsealed = false;
  relicRevealProgress = 0;
  unsealedBanner.classList.remove('visible');
  stampAnim.active = false;
  world.stampGroup.visible = false;

  sealButtons.forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.seal) === index);
  });
  if (announce) {
    showActionBadge(`✦ ${sealData.preset.name.toUpperCase()}`, 1.4);
  }
}

loadSeal(0, false);

// ---------------------------------------------------------------------------
// Raycasting Helpers (Maps Screen Pointer -> Tray Local XZ Plane)
// ---------------------------------------------------------------------------
const raycaster = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const hitPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.26);
const tmpWorldPt = new THREE.Vector3();
const tmpLocalPt = new THREE.Vector3();

function pointerToTrayXZ(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ndc, camera);
  if (!raycaster.ray.intersectPlane(hitPlane, tmpWorldPt)) return null;
  tmpLocalPt.copy(tmpWorldPt);
  world.trayGroup.worldToLocal(tmpLocalPt);
  return { x: tmpLocalPt.x, z: tmpLocalPt.z };
}

// ---------------------------------------------------------------------------
// Tactile Destruction Actions (Detach Wax, Peel Foil, Release Pearls, Slice, Brush)
// ---------------------------------------------------------------------------
function releaseOrnaments(shard, impulseX = 0, impulseZ = 0, popUp = 1.6) {
  for (const p of shard.ornaments) {
    if (p.detached) continue;
    p.detached = true;
    const ang = Math.random() * Math.PI * 2;
    p.vx = impulseX + Math.cos(ang) * (0.8 + Math.random() * 1.1);
    p.vy = popUp + Math.random() * 1.4;
    p.vz = impulseZ + Math.sin(ang) * (0.8 + Math.random() * 1.1);
  }
}

function peelFoilCap(cap, dirX = 0, dirZ = 0, strength = 1.0) {
  if (!cap || cap.state === 'peeled') return false;
  cap.state = 'peeled';
  const ang = Math.atan2(dirZ, dirX) || Math.random() * Math.PI * 2;
  const spd = (1.1 + Math.random() * 1.4) * strength;
  cap.vx = Math.cos(ang) * spd + (Math.random() - 0.5) * 0.6;
  cap.vy = (2.1 + Math.random() * 1.6) * strength;
  cap.vz = Math.sin(ang) * spd + (Math.random() - 0.5) * 0.6;
  // Dramatic metallic leaf curling tumble!
  cap.vrx = (Math.random() > 0.5 ? 1 : -1) * (5.5 + Math.random() * 5.0);
  cap.vry = (Math.random() - 0.5) * 6.0;
  cap.vrz = (Math.random() > 0.5 ? 1 : -1) * (5.5 + Math.random() * 5.0);

  if (cap.parentShard) {
    releaseOrnaments(cap.parentShard, cap.vx * 0.45, cap.vz * 0.45, 1.8);
  }
  world.spawnParticles(cap.x, cap.y + 0.04, cap.z, 5, sealData.preset.foilColor, true);
  return true;
}

function detachWaxShard(shard, pushX = 0, pushZ = 0, popStrength = 1.0) {
  if (!shard || shard.state === 'detached') return false;
  shard.state = 'detached';
  shard.squish = 0;
  shard.mesh.scale.set(1, 1, 1);

  const radialLen = Math.hypot(shard.x, shard.z) || 1;
  const outX = shard.x / radialLen;
  const outZ = shard.z / radialLen;
  const spd = (0.9 + Math.random() * 1.35) * popStrength;

  shard.vx = pushX + outX * spd * 0.65 + (Math.random() - 0.5) * 0.7;
  shard.vy = (1.75 + Math.random() * 1.65) * popStrength;
  shard.vz = pushZ + outZ * spd * 0.65 + (Math.random() - 0.5) * 0.7;
  shard.vrx = (Math.random() - 0.5) * 8.5;
  shard.vry = (Math.random() - 0.5) * 5.5;
  shard.vrz = (Math.random() - 0.5) * 8.5;

  // Release pearls & pop attached foil cap off with slight lag for lush dual-layer separation!
  releaseOrnaments(shard, shard.vx * 0.6, shard.vz * 0.6, 2.2);
  if (shard.foil && shard.foil.state === 'attached') {
    peelFoilCap(shard.foil, shard.vx * 0.8, shard.vz * 0.8, popStrength * 0.92);
  }

  // Burst crisp 3D fractured wax crumbs + gold leaf flecks!
  world.spawnParticles(shard.x, shard.y + 0.18, shard.z, 7, sealData.preset.waxColor, false);
  world.spawnParticles(shard.x, shard.y + 0.34, shard.z, 4, sealData.preset.foilColor, true);
  return true;
}

function applyHandsTap(pt) {
  if (!sealData) return;
  let cracked = 0;
  // Sort intact wax shards by distance to tap point
  const candidates = sealData.waxShards
    .filter((s) => s.state !== 'detached')
    .map((s) => ({ s, d: Math.hypot(s.x - pt.x, s.z - pt.z) }))
    .filter((item) => item.d < 0.78)
    .sort((a, b) => a.d - b.d);

  const maxCrack = Math.min(3, candidates.length);
  for (let i = 0; i < maxCrack; i++) {
    const s = candidates[i].s;
    const dx = s.x - pt.x;
    const dz = s.z - pt.z;
    const dl = Math.hypot(dx, dz) || 1;
    if (detachWaxShard(s, (dx / dl) * 1.4, (dz / dl) * 1.4, 1.0)) {
      cracked++;
    }
  }

  if (cracked > 0) {
    audio.playWaxCrack(0.95);
    trayShake = Math.max(trayShake, 0.25);
    showActionBadge(cracked >= 2 ? '✦ WAX SHATTER' : '✦ WAX CRACK', 1.15);
  } else {
    // Flick loose pieces near tap
    let nudged = 0;
    for (const s of sealData.waxShards) {
      if (s.state !== 'detached') continue;
      const dx = s.x - pt.x;
      const dz = s.z - pt.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.75) {
        const dl = d || 1;
        s.vx += (dx / dl) * 2.2;
        s.vy += 1.3;
        s.vz += (dz / dl) * 2.2;
        nudged++;
      }
    }
    if (nudged > 0) audio.playWaxCrack(0.5);
  }
}

function applyHandsSquish(pt, strength = 1.0) {
  if (!sealData) return 0;
  let squished = 0;
  for (const s of sealData.waxShards) {
    if (s.state === 'detached') continue;
    const d = Math.hypot(s.x - pt.x, s.z - pt.z);
    if (d < 0.85) {
      const f = (1 - d / 0.85) * strength;
      s.squish = Math.min(1, Math.max(s.squish, f));
      squished++;
    }
  }
  return squished;
}

function applyHandsTear(prevPt, currPt) {
  if (!sealData) return;
  const vx = currPt.x - prevPt.x;
  const vz = currPt.z - prevPt.z;
  const len = Math.hypot(vx, vz) || 1;
  const dx = vx / len;
  const dz = vz / len;

  let hitCount = 0;
  for (const s of sealData.waxShards) {
    const d = Math.hypot(s.x - currPt.x, s.z - currPt.z);
    if (s.state !== 'detached' && d < 0.56) {
      if (detachWaxShard(s, dx * 2.1, dz * 2.1, 0.95)) hitCount++;
    } else if (s.state === 'detached' && d < 0.65) {
      s.vx += dx * 2.6;
      s.vz += dz * 2.6;
      s.vy = Math.max(s.vy, 0.65);
    }
  }
  if (hitCount > 0) {
    audio.playWaxCrack(0.88);
    showActionBadge('✦ WAX TEAR', 1.0);
  }
}

function applyCleanSlice(prevPt, currPt) {
  if (!sealData) return;
  const vx = currPt.x - prevPt.x;
  const vz = currPt.z - prevPt.z;
  const len = Math.hypot(vx, vz);
  const dx = len > 0.01 ? vx / len : 0.707;
  const dz = len > 0.01 ? vz / len : 0.707;
  // Left/Right perpendicular parting normal!
  const nx = -dz;
  const nz = dx;

  let sliced = 0;
  for (const s of sealData.waxShards) {
    if (s.state === 'detached') continue;
    const rx = s.x - currPt.x;
    const rz = s.z - currPt.z;
    const d = Math.hypot(rx, rz);
    if (d < 0.62) {
      const side = (rx * nx + rz * nz) >= 0 ? 1 : -1;
      if (detachWaxShard(s, nx * side * 2.6 + dx * 0.4, nz * side * 2.6 + dz * 0.4, 0.85)) {
        // Cleaner flat lateral cleave spin!
        s.vrx *= 0.45;
        s.vrz *= 0.45;
        sliced++;
      }
    }
  }
  if (sliced > 0) {
    audio.playCleanSlice();
    world.spawnParticles(currPt.x, 0.36, currPt.z, 8, 0xfff1b8, true);
    showActionBadge('✦ CLEAN SLICE', 1.15);
  }
}

function applyFoilPeel(pt, dirX = 0, dirZ = 0) {
  if (!sealData) return;
  let peeled = 0;
  for (const cap of sealData.foilCaps) {
    if (cap.state === 'peeled') continue;
    const d = Math.hypot(cap.x - pt.x, cap.z - pt.z);
    if (d < 0.68) {
      if (peelFoilCap(cap, dirX || (cap.x - pt.x), dirZ || (cap.z - pt.z), 1.05)) {
        peeled++;
      }
    }
  }
  if (peeled > 0) {
    audio.playFoilPeel();
    showActionBadge('✦ FOIL PEEL', 1.15);
  }
}

function applyBrushSweep(prevPt, currPt) {
  if (!sealData) return;
  const vx = currPt.x - prevPt.x;
  const vz = currPt.z - prevPt.z;
  const len = Math.hypot(vx, vz);
  const hasDir = len > 0.015;
  const dx = hasDir ? vx / len : 0;
  const dz = hasDir ? vz / len : 0;

  let swept = 0;
  const radius = 1.15;

  for (const s of sealData.waxShards) {
    if (s.state !== 'detached') continue;
    const rx = s.x - currPt.x;
    const rz = s.z - currPt.z;
    const d = Math.hypot(rx, rz);
    if (d < radius) {
      const f = (1 - d / radius) * 3.8;
      const dl = d || 1;
      s.vx += (hasDir ? dx : rx / dl) * f;
      s.vz += (hasDir ? dz : rz / dl) * f;
      s.vy = Math.max(s.vy, 0.45);
      swept++;
    }
  }
  for (const cap of sealData.foilCaps) {
    if (cap.state !== 'peeled') continue;
    const rx = cap.x - currPt.x;
    const rz = cap.z - currPt.z;
    const d = Math.hypot(rx, rz);
    if (d < radius) {
      const f = (1 - d / radius) * 4.4;
      const dl = d || 1;
      cap.vx += (hasDir ? dx : rx / dl) * f;
      cap.vz += (hasDir ? dz : rz / dl) * f;
      cap.vy = Math.max(cap.vy, 0.65);
      swept++;
    }
  }
  for (const p of sealData.pearls) {
    if (!p.detached) continue;
    const rx = p.x - currPt.x;
    const rz = p.z - currPt.z;
    const d = Math.hypot(rx, rz);
    if (d < radius) {
      const f = (1 - d / radius) * 4.8;
      const dl = d || 1;
      p.vx += (hasDir ? dx : rx / dl) * f;
      p.vz += (hasDir ? dz : rz / dl) * f;
      p.vy = Math.max(p.vy, 0.5);
      swept++;
    }
  }
  if (swept > 0) {
    audio.playBrushClatter();
    showActionBadge('✦ BRUSH SWEEP', 0.9);
  }
}

// ---------------------------------------------------------------------------
// Studio Action Buttons (Gild / Stamp / Shake / Play Again)
// ---------------------------------------------------------------------------
function triggerGild() {
  audio.playGoldShower();
  world.spawnGildPearls(sealData.pearls, sealData.pearlMats, 18);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    world.spawnParticles(Math.cos(a) * 0.9, 1.9, Math.sin(a) * 0.9, 5, sealData.preset.foilColor, true);
  }
  showActionBadge('✦ 24K GILD', 1.35);
}

function triggerBrassStamp() {
  audio.ensureContext();
  if (stampAnim.active) return;
  stampAnim.active = true;
  stampAnim.t = 0;
  stampAnim.impacted = false;
  world.stampGroup.visible = true;
  world.stampGroup.position.set(0, 5.8, 0);
  world.stampGroup.rotation.set(0, 0, 0);
  showActionBadge("✦ BRASS STAMP '27", 1.5);
}

function triggerTrayShake() {
  audio.playWaxCrack(0.72);
  trayShake = 1.0;
  trayShakePhase = 0;
  world.joltParticles(1.25);

  let intactCracked = 0;
  for (const s of sealData.waxShards) {
    if (s.state === 'detached') {
      s.vy += 1.6 + Math.random() * 1.5;
      s.vx += (Math.random() - 0.5) * 2.6;
      s.vz += (Math.random() - 0.5) * 2.6;
      s.vrx += (Math.random() - 0.5) * 5;
      s.vrz += (Math.random() - 0.5) * 5;
    } else if (intactCracked < 2 && Math.hypot(s.x, s.z) > 1.15 && Math.random() > 0.55) {
      detachWaxShard(s, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, 0.85);
      intactCracked++;
    }
  }
  for (const cap of sealData.foilCaps) {
    if (cap.state === 'peeled') {
      cap.vy += 2.0 + Math.random() * 1.6;
      cap.vx += (Math.random() - 0.5) * 2.8;
      cap.vz += (Math.random() - 0.5) * 2.8;
    }
  }
  for (const p of sealData.pearls) {
    if (p.detached) {
      p.vy += 2.1 + Math.random() * 1.6;
      p.vx += (Math.random() - 0.5) * 3.0;
      p.vz += (Math.random() - 0.5) * 3.0;
    }
  }
  showActionBadge('✦ TRAY SHAKE', 1.2);
}

// ---------------------------------------------------------------------------
// Unified Pointer Input (Tap / Hold-Squish / Drag-Tear / Slice / Peel / Brush)
// ---------------------------------------------------------------------------
let pointerDown = false;
let activePointerId = null;
let downClientX = 0;
let downClientY = 0;
let downTime = 0;
let dragged = false;
let squishedThisHold = false;
let lastTrayPt = null;

canvas.addEventListener('pointerdown', (e) => {
  if (activePointerId !== null && activePointerId !== e.pointerId) return;
  audio.ensureContext();
  pointerDown = true;
  activePointerId = e.pointerId;
  downClientX = e.clientX;
  downClientY = e.clientY;
  downTime = performance.now();
  dragged = false;
  squishedThisHold = false;
  lastTrayPt = pointerToTrayXZ(e.clientX, e.clientY);

  if (lastTrayPt) {
    cursorRing.position.set(lastTrayPt.x, 0.52, lastTrayPt.z);
    cursorRing.material.opacity = 0.55;
    if (currentTool === 'peel') {
      applyFoilPeel(lastTrayPt);
    } else if (currentTool === 'brush') {
      applyBrushSweep(lastTrayPt, lastTrayPt);
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointerDown || e.pointerId !== activePointerId) return;
  const pt = pointerToTrayXZ(e.clientX, e.clientY);
  if (!pt) return;

  cursorRing.position.set(pt.x, 0.52, pt.z);
  cursorRing.material.opacity = 0.72;

  const screenMove = Math.hypot(e.clientX - downClientX, e.clientY - downClientY);
  if (screenMove > 14) dragged = true;

  if (dragged && lastTrayPt) {
    const moveDist = Math.hypot(pt.x - lastTrayPt.x, pt.z - lastTrayPt.z);
    if (moveDist > 0.08) {
      if (currentTool === 'hands') {
        applyHandsTear(lastTrayPt, pt);
      } else if (currentTool === 'slice') {
        applyCleanSlice(lastTrayPt, pt);
      } else if (currentTool === 'peel') {
        applyFoilPeel(pt, pt.x - lastTrayPt.x, pt.z - lastTrayPt.z);
      } else if (currentTool === 'brush') {
        applyBrushSweep(lastTrayPt, pt);
      }
      lastTrayPt = pt;
    }
  }
});

function handlePointerEnd(e) {
  if (!pointerDown || e.pointerId !== activePointerId) return;
  const pt = pointerToTrayXZ(e.clientX, e.clientY) || lastTrayPt;
  const elapsed = performance.now() - downTime;

  if (!dragged && pt) {
    if (currentTool === 'hands') {
      if (squishedThisHold) {
        // Release after warm squish pops cleanly into a crack!
        applyHandsTap(pt);
      } else if (elapsed < 300) {
        applyHandsTap(pt);
      }
    } else if (currentTool === 'slice') {
      applyCleanSlice({ x: pt.x - 0.25, z: pt.z - 0.25 }, { x: pt.x + 0.25, z: pt.z + 0.25 });
    } else if (currentTool === 'peel') {
      applyFoilPeel(pt);
    } else if (currentTool === 'brush') {
      applyBrushSweep(pt, pt);
    }
  }

  pointerDown = false;
  activePointerId = null;
  lastTrayPt = null;
  cursorRing.material.opacity = 0;
}

canvas.addEventListener('pointerup', handlePointerEnd);
canvas.addEventListener('pointercancel', handlePointerEnd);

// ---------------------------------------------------------------------------
// UI Button Bindings
// ---------------------------------------------------------------------------
toolButtons.forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

sealButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    audio.ensureContext();
    audio.playGoldShower();
    loadSeal(Number(btn.dataset.seal), true);
  });
});

btnSound.addEventListener('click', () => {
  const muted = audio.toggleMute();
  btnSound.classList.toggle('muted', muted);
  btnSound.setAttribute('aria-label', muted ? 'Unmute Sound' : 'Mute Sound');
});

btnHaptics.addEventListener('click', () => {
  const on = audio.toggleHaptics();
  btnHaptics.classList.toggle('muted', !on);
  btnHaptics.setAttribute('aria-label', on ? 'Disable Haptics' : 'Enable Haptics');
});

btnReset.addEventListener('click', () => {
  audio.ensureContext();
  audio.playGoldShower();
  loadSeal(currentSealIndex, true);
});

btnGild.addEventListener('click', triggerGild);
btnStamp.addEventListener('click', triggerBrassStamp);
btnShake.addEventListener('click', triggerTrayShake);

// ---------------------------------------------------------------------------
// Physics, 3D Brass Stamp Animation & 2027 Relic Reveal Loop
// ---------------------------------------------------------------------------
let lastTime = performance.now();

function updateStampAnimation(dt) {
  if (!stampAnim.active) return;
  stampAnim.t += dt;
  const t = stampAnim.t;

  if (t < 0.20) {
    // Dramatic heavy accelerating downward slam!
    const p = t / 0.20;
    const ease = p * p * p;
    world.stampGroup.position.y = 5.8 - ease * (5.8 - 0.34);
    world.stampGroup.rotation.z = (1 - ease) * 0.08;
  } else if (!stampAnim.impacted) {
    stampAnim.impacted = true;
    world.stampGroup.position.y = 0.34;
    audio.playBrassStamp();
    trayShake = 1.15;
    trayShakePhase = 0;

    // Radial stamp impact cracks & flings intact center/ring wax shards outward!
    for (const s of sealData.waxShards) {
      const r = Math.hypot(s.x, s.z);
      if (s.state !== 'detached' && r < 1.18) {
        const ang = Math.atan2(s.z, s.x) || Math.random() * Math.PI * 2;
        detachWaxShard(s, Math.cos(ang) * 2.8, Math.sin(ang) * 2.8, 1.15);
      } else if (s.state === 'detached' && r < 1.6) {
        const ang = Math.atan2(s.z, s.x);
        s.vx += Math.cos(ang) * 2.4;
        s.vy += 1.6;
        s.vz += Math.sin(ang) * 2.4;
      }
    }
    world.spawnParticles(0, 0.42, 0, 22, sealData.preset.foilColor, true);
    world.spawnParticles(0, 0.32, 0, 14, sealData.preset.waxColor, false);
  } else if (t < 0.52) {
    // Heavy satisfying press dwell with tiny recoil settle
    world.stampGroup.position.y = 0.34 + Math.sin((t - 0.20) * 18) * 0.015;
  } else if (t < 0.96) {
    // Smooth dramatic upward lift revealing the stamped crater & 2027 Relic!
    const p = (t - 0.52) / 0.44;
    const ease = p * p;
    world.stampGroup.position.y = 0.34 + ease * 5.9;
    world.stampGroup.rotation.z = ease * -0.09;
  } else {
    stampAnim.active = false;
    world.stampGroup.visible = false;
  }
}

function updatePhysics(dt, nowSec) {
  if (!sealData) return;

  // Handle continuous Hold-Squish in Hands mode
  if (pointerDown && !dragged && currentTool === 'hands' && lastTrayPt) {
    const heldMs = performance.now() - downTime;
    if (heldMs > 180) {
      const sqCount = applyHandsSquish(lastTrayPt, Math.min(1, (heldMs - 180) / 240));
      if (sqCount > 0 && !squishedThisHold) {
        squishedThisHold = true;
        audio.playWaxSquish();
        showActionBadge('✦ WARM SQUISH', 1.1);
      }
      if (heldMs > 540 && squishedThisHold) {
        // Holding long enough bursts into a radial fracture!
        applyHandsTap(lastTrayPt);
        squishedThisHold = false;
        downTime = performance.now() + 99999;
      }
    }
  }

  // Update 3D Wax Shards (Intact Squish Recovery + Detached Rigid-Body Tumbling on Paper)
  let centerTotal = 0;
  let centerCleared = 0;
  const rx0 = sealData.relicHome ? sealData.relicHome.x : 0;
  const rz0 = sealData.relicHome ? sealData.relicHome.z : 0;

  for (const s of sealData.waxShards) {
    if (s.isCenter) {
      centerTotal++;
      if (s.state === 'detached' || Math.hypot(s.x - rx0, s.z - rz0) > 0.74) centerCleared++;
    }

    if (s.state !== 'detached') {
      // Smooth elastic squish recovery when released
      if (!pointerDown || currentTool !== 'hands') {
        s.squish = Math.max(0, s.squish - dt * 3.5);
      }
      const sy = 1 - s.squish * 0.34;
      const sxz = 1 + s.squish * 0.08;
      s.mesh.scale.set(sxz, sy, sxz);
      if (s.foil && s.foil.state === 'attached') {
        s.foil.mesh.position.y = s.homeY + 0.331 * sy;
        s.foil.mesh.scale.set(sxz, 1, sxz);
      }
      continue;
    }

    // Detached rigid-body kinematics on the wrinkled cotton stationery!
    s.vy -= 14.5 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.rx += s.vrx * dt;
    s.ry += s.vry * dt;
    s.rz += s.vrz * dt;

    const floorY = 0.055;
    if (s.y < floorY) {
      s.y = floorY;
      if (Math.abs(s.vy) > 0.55) {
        s.vy = -s.vy * 0.24;
      } else {
        s.vy = 0;
      }
      // Realistic paper friction + gentle settle onto flat face!
      const damp = Math.pow(0.06, dt);
      s.vx *= damp;
      s.vz *= damp;
      s.vrx *= Math.pow(0.02, dt);
      s.vry *= Math.pow(0.04, dt);
      s.vrz *= Math.pow(0.02, dt);

      // Snap pitch/roll gently toward nearest flat resting angle (0 or PI) so shards rest authentically!
      const targetRx = Math.round(s.rx / Math.PI) * Math.PI;
      const targetRz = Math.round(s.rz / Math.PI) * Math.PI;
      s.rx += (targetRx - s.rx) * Math.min(1, dt * 8.5);
      s.rz += (targetRz - s.rz) * Math.min(1, dt * 8.5);
    }

    // Keep inside wooden walnut tray rim
    if (Math.abs(s.x) > 1.98) {
      s.x = Math.sign(s.x) * 1.98;
      s.vx = -s.vx * 0.38;
    }
    if (Math.abs(s.z) > 2.34) {
      s.z = Math.sign(s.z) * 2.34;
      s.vz = -s.vz * 0.38;
    }

    s.mesh.position.set(s.x, s.y, s.z);
    s.mesh.rotation.set(s.rx, s.ry, s.rz);
  }

  // Soft mutual separation between settled detached shards so they fan out naturally!
  const detached = sealData.waxShards.filter((s) => s.state === 'detached');
  for (let i = 0; i < detached.length; i++) {
    const a = detached[i];
    for (let j = i + 1; j < detached.length; j++) {
      const b = detached[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const d = Math.hypot(dx, dz);
      const minDist = 0.42;
      if (d > 0.001 && d < minDist) {
        const push = (minDist - d) * 0.16;
        const nx = dx / d;
        const nz = dz / d;
        a.x -= nx * push;
        a.z -= nz * push;
        b.x += nx * push;
        b.z += nz * push;
      }
    }
  }

  // Update Peeled Hammered Foil Caps (Lighter fluttering gravity & metallic glide!)
  for (const cap of sealData.foilCaps) {
    if (cap.state !== 'peeled') continue;
    cap.vy -= 9.8 * dt;
    cap.x += cap.vx * dt;
    cap.y += cap.vy * dt;
    cap.z += cap.vz * dt;
    cap.rx += cap.vrx * dt;
    cap.ry += cap.vry * dt;
    cap.rz += cap.vrz * dt;

    const floorY = 0.045;
    if (cap.y < floorY) {
      cap.y = floorY;
      cap.vy = Math.abs(cap.vy) > 0.45 ? -cap.vy * 0.22 : 0;
      const damp = Math.pow(0.05, dt);
      cap.vx *= damp;
      cap.vz *= damp;
      cap.vrx *= Math.pow(0.02, dt);
      cap.vry *= Math.pow(0.04, dt);
      cap.vrz *= Math.pow(0.02, dt);

      const targetRx = Math.round(cap.rx / Math.PI) * Math.PI;
      const targetRz = Math.round(cap.rz / Math.PI) * Math.PI;
      cap.rx += (targetRx - cap.rx) * Math.min(1, dt * 10);
      cap.rz += (targetRz - cap.rz) * Math.min(1, dt * 10);
    }
    if (Math.abs(cap.x) > 2.04) {
      cap.x = Math.sign(cap.x) * 2.04;
      cap.vx = -cap.vx * 0.35;
    }
    if (Math.abs(cap.z) > 2.40) {
      cap.z = Math.sign(cap.z) * 2.40;
      cap.vz = -cap.vz * 0.35;
    }
    cap.mesh.position.set(cap.x, cap.y, cap.z);
    cap.mesh.rotation.set(cap.rx, cap.ry, cap.rz);
  }

  // Update Rolling 3D Artisanal Pearls!
  for (const p of sealData.pearls) {
    if (!p.detached) continue;
    p.vy -= 14.0 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;

    const floorY = p.radius + 0.015;
    if (p.y < floorY) {
      p.y = floorY;
      p.vy = Math.abs(p.vy) > 0.45 ? -p.vy * 0.42 : 0;
      const damp = Math.pow(0.18, dt);
      p.vx *= damp;
      p.vz *= damp;
    }
    if (Math.abs(p.x) > 2.06) {
      p.x = Math.sign(p.x) * 2.06;
      p.vx = -p.vx * 0.52;
    }
    if (Math.abs(p.z) > 2.42) {
      p.z = Math.sign(p.z) * 2.42;
      p.vz = -p.vz * 0.52;
    }
    p.mesh.position.set(p.x, p.y, p.z);
  }

  // Check Hidden 2027 Golden Relic Unsealing Climax!
  const clearRatio = centerTotal > 0 ? centerCleared / centerTotal : 0;
  if (!relicUnsealed && clearRatio >= 0.62) {
    relicUnsealed = true;
    audio.playRelicUnsealed();
    showActionBadge('✦ 2027 UNSEALED!', 3.2);
    unsealedBanner.classList.add('visible');
    world.spawnParticles(rx0, 0.35, rz0, 36, 0xffe282, true);
    world.spawnParticles(rx0, 0.25, rz0, 14, sealData.preset.foilColor, true);
  }

  if (relicUnsealed) {
    relicRevealProgress = Math.min(1, relicRevealProgress + dt * 1.4);
    const ease = 1 - Math.pow(1 - relicRevealProgress, 3);
    const baseRelicScale = currentSealIndex === 1 ? 0.60 : 1.0;
    world.relicGroup.position.y = 0.015 + ease * 0.22 + Math.sin(nowSec * 2.4) * 0.025;
    world.relicGroup.rotation.y = Math.sin(nowSec * 1.2) * 0.16;
    world.relicGroup.scale.setScalar(baseRelicScale * (1 + ease * 0.12));
    world.relicHaloMat.opacity = 0.48 + Math.sin(nowSec * 3.2) * 0.12;
    world.relicLight.intensity = 2.1 + Math.sin(nowSec * 3.0) * 0.35;
  } else {
    world.relicLight.intensity = clearRatio * 0.75;
    world.relicHaloMat.opacity = clearRatio * 0.18;
  }

  // Tray Spring Shake Oscillation
  if (trayShake > 0.004) {
    trayShakePhase += dt * 48;
    const mag = trayShake * 0.14;
    world.trayGroup.position.x = Math.sin(trayShakePhase) * mag;
    world.trayGroup.position.z = Math.cos(trayShakePhase * 0.85) * mag * 0.65;
    world.trayGroup.rotation.z = Math.sin(trayShakePhase * 1.1) * trayShake * 0.022;
    trayShake *= Math.pow(0.015, dt);
  } else {
    world.trayGroup.position.set(0, 0, 0);
    world.trayGroup.rotation.z = 0;
  }

  // Action Pill fade timer (restores micro-hint cleanly with ZERO overlap!)
  if (pillTimer > 0) {
    pillTimer -= dt;
    if (pillTimer <= 0) {
      actionPill.classList.remove('visible');
      hintText.classList.remove('hidden');
    }
  }
}

function animate(nowMs) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (nowMs - lastTime) / 1000);
  lastTime = nowMs;

  updateStampAnimation(dt);
  updatePhysics(dt, nowMs * 0.001);
  world.updateParticles(dt);

  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
