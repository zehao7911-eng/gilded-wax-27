import * as THREE from '../vendor/three.module.min.js';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function createRng(seed = 2027) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 1. Rich Dark Hand-Rubbed Espresso Walnut Atelier Desk Texture
function createWalnutDeskTexture() {
  const w = 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = createRng(901);

  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#22120b');
  g.addColorStop(0.5, '#170b06');
  g.addColorStop(1, '#100704');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 240; i++) {
    const x = rng() * w;
    const width = 1 + rng() * 5;
    ctx.fillStyle = rng() > 0.45 ? 'rgba(72, 38, 20, 0.24)' : 'rgba(8, 3, 1, 0.34)';
    ctx.fillRect(x, 0, width, h);
  }
  for (let i = 0; i < 65; i++) {
    ctx.fillStyle = 'rgba(255, 212, 160, 0.018)';
    ctx.fillRect(0, rng() * h, w, 2 + rng() * 4);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2. Artisanal Handmade Cotton Rag Stationery Paper (Cream Albedo + Crease & Fiber Bump)
function createHandmadePaperMaps() {
  const size = 512;
  const alb = makeCanvas(size, size);
  const actx = alb.getContext('2d');
  const bmp = makeCanvas(size, size);
  const bctx = bmp.getContext('2d');
  const rng = createRng(2027);

  const g = actx.createRadialGradient(256, 256, 30, 256, 256, 340);
  g.addColorStop(0.0, '#f4e6cc');
  g.addColorStop(0.7, '#e4cfac');
  g.addColorStop(1.0, '#cbb085');
  actx.fillStyle = g;
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Subtle artisanal paper fold creases & crinkles
  for (let i = 0; i < 24; i++) {
    const x1 = rng() * size;
    const y1 = rng() * size;
    const ang = rng() * Math.PI * 2;
    const len = 90 + rng() * 210;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    actx.strokeStyle = rng() > 0.5 ? 'rgba(255, 250, 238, 0.22)' : 'rgba(128, 96, 58, 0.14)';
    actx.lineWidth = 3 + rng() * 7;
    actx.beginPath();
    actx.moveTo(x1, y1);
    actx.lineTo(x2, y2);
    actx.stroke();

    bctx.strokeStyle = rng() > 0.5 ? 'rgba(215,215,215,0.34)' : 'rgba(45,45,45,0.34)';
    bctx.lineWidth = 4 + rng() * 8;
    bctx.beginPath();
    bctx.moveTo(x1, y1);
    bctx.lineTo(x2, y2);
    bctx.stroke();
  }

  for (let i = 0; i < 1400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 0.6 + rng() * 1.5;
    actx.fillStyle = rng() > 0.35 ? 'rgba(138, 102, 62, 0.13)' : 'rgba(255, 248, 232, 0.18)';
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();

    bctx.fillStyle = rng() > 0.5 ? 'rgba(180,180,180,0.28)' : 'rgba(90,90,90,0.28)';
    bctx.fillRect(x, y, 2, 2);
  }

  // Delicate blind-debossed gilded hairline border
  actx.strokeStyle = 'rgba(176, 134, 72, 0.45)';
  actx.lineWidth = 2.5;
  actx.strokeRect(24, 24, size - 48, size - 48);
  actx.strokeStyle = 'rgba(176, 134, 72, 0.24)';
  actx.lineWidth = 1.2;
  actx.strokeRect(32, 32, size - 64, size - 64);

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

// 3. Bespoke Hand-Beaten Luminous Foil + Embossed Relief Crest Maps (One Per Seal!)
function createEmbossedFoilCrest(type) {
  const size = 512;
  const alb = makeCanvas(size, size);
  const actx = alb.getContext('2d');
  const bmp = makeCanvas(size, size);
  const bctx = bmp.getContext('2d');
  const rng = createRng(type === 'crimson27' ? 7727 : type === 'sapphireMoon' ? 7728 : type === 'emeraldClover' ? 7729 : 7730);

  const palettes = {
    crimson27: { hi: '#fff4be', mid: '#f5c758', lo: '#c98f22', ink: '#80510b', sheen: '#fff9dc' },
    sapphireMoon: { hi: '#ffffff', mid: '#dfe9f8', lo: '#9eb4d6', ink: '#4d658a', sheen: '#ffffff' },
    emeraldClover: { hi: '#ffead8', mid: '#f2b192', lo: '#c57756', ink: '#7d3d24', sheen: '#fff4ea' },
    roseHeart: { hi: '#fff7dd', mid: '#f7d89c', lo: '#caa05a', ink: '#7e5920', sheen: '#fffbe9' },
  };
  const pal = palettes[type] || palettes.crimson27;

  // Radiant luminous hand-beaten metallic leaf base gradient!
  const rg = actx.createRadialGradient(210, 195, 20, 256, 256, 260);
  rg.addColorStop(0.0, pal.hi);
  rg.addColorStop(0.45, pal.mid);
  rg.addColorStop(0.95, pal.lo);
  actx.fillStyle = rg;
  actx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Hand-hammered metallic leaf dimples & gleaming highlights
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 6 + rng() * 20;
    const bright = rng() > 0.45;
    const g2 = actx.createRadialGradient(x, y, 1, x, y, r);
    g2.addColorStop(0, bright ? 'rgba(255,252,235,0.22)' : 'rgba(90,54,14,0.12)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    actx.fillStyle = g2;
    actx.beginPath();
    actx.arc(x, y, r, 0, Math.PI * 2);
    actx.fill();

    const bv = bright ? 195 : 70;
    const bg = bctx.createRadialGradient(x, y, 1, x, y, r);
    bg.addColorStop(0, `rgba(${bv},${bv},${bv},0.42)`);
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    bctx.fillStyle = bg;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Embossed Bespoke Seal Engraving per Preset!
  const cx = 256;
  const cy = 256;

  function drawEmbossedStroke(drawFn, width = 5) {
    actx.save();
    actx.strokeStyle = pal.ink;
    actx.lineWidth = width + 2;
    actx.globalAlpha = 0.52;
    actx.translate(2, 3);
    drawFn(actx);
    actx.restore();

    actx.save();
    actx.strokeStyle = pal.sheen;
    actx.lineWidth = width;
    actx.globalAlpha = 0.85;
    drawFn(actx);
    actx.restore();

    bctx.save();
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = width + 2;
    drawFn(bctx);
    bctx.restore();
  }

  if (type === 'crimson27') {
    // Double embossed royal collar ring + sunburst ticks + crisp bold Serif "'27" & "NEW YEAR"!
    drawEmbossedStroke((c) => {
      c.beginPath();
      c.arc(cx, cy, 178, 0, Math.PI * 2);
      c.stroke();
    }, 6);
    drawEmbossedStroke((c) => {
      c.beginPath();
      c.arc(cx, cy, 152, 0, Math.PI * 2);
      c.stroke();
    }, 3);

    // Engraved botanical laurel arcs flanking the '27 crest
    for (let side of [-1, 1]) {
      for (let k = -4; k <= 4; k++) {
        const a = (side === 1 ? 0 : Math.PI) + k * 0.21;
        const lx = cx + Math.cos(a) * 165;
        const ly = cy + Math.sin(a) * 165;
        drawEmbossedStroke((c) => {
          c.beginPath();
          c.ellipse(lx, ly, 9, 4.2, a + Math.PI / 2, 0, Math.PI * 2);
          c.stroke();
        }, 2.4);
      }
    }

    // Crisp Embossed "2027" + Starburst Crest!
    const drawText = (c, fill, ox, oy) => {
      c.save();
      c.fillStyle = fill;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '700 108px Georgia, "Times New Roman", serif';
      c.fillText('27', cx + ox, cy + 4 + oy);
      c.font = '700 22px Georgia, serif';
      c.fillText('✦  NEW YEAR  ✦', cx + ox, cy + 78 + oy);
      c.fillText('★   ✦   ★', cx + ox, cy - 76 + oy);
      c.restore();
    };
    drawText(actx, pal.ink, 2.5, 3.5);
    drawText(actx, pal.sheen, 0, 0);
    drawText(bctx, '#ffffff', 0, 0);
  } else if (type === 'sapphireMoon') {
    // Celestial silver filigree arcs & delicate constellations aligned cleanly inside shifted Crescent Moon + Star!
    drawEmbossedStroke((c) => {
      c.beginPath();
      c.arc(cx + 4, cy, 174, 0.76, Math.PI * 2 - 0.76);
      c.stroke();
    }, 4.5);
    drawEmbossedStroke((c) => {
      c.beginPath();
      c.arc(cx + 4, cy, 144, 0.88, Math.PI * 2 - 0.88);
      c.stroke();
    }, 2.5);
    const stars = [
      [162, 178, 22], [140, 264, 26], [178, 350, 20], [402, 264, 28],
    ];
    for (const [sx, sy, sr] of stars) {
      drawEmbossedStroke((c) => {
        c.beginPath();
        c.moveTo(sx, sy - sr);
        c.quadraticCurveTo(sx, sy, sx + sr, sy);
        c.quadraticCurveTo(sx, sy, sx, sy + sr);
        c.quadraticCurveTo(sx, sy, sx - sr, sy);
        c.quadraticCurveTo(sx, sy, sx, sy - sr);
        c.stroke();
      }, 3.2);
    }
  } else if (type === 'emeraldClover') {
    // Botanical rose-gold leaf veins radiating cleanly into all 4 clover petals!
    const dirs = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    for (const [dx, dy] of dirs) {
      drawEmbossedStroke((c) => {
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + dx * 124, cy + dy * 124);
        c.stroke();
      }, 4.2);
      drawEmbossedStroke((c) => {
        c.beginPath();
        c.arc(cx + dx * 96, cy + dy * 96, 62, 0, Math.PI * 2);
        c.stroke();
      }, 2.8);
    }
    drawEmbossedStroke((c) => {
      c.beginPath();
      c.arc(cx, cy, 34, 0, Math.PI * 2);
      c.stroke();
    }, 4);
  } else if (type === 'roseHeart') {
    // Baroque champagne-gold filigree concentric heart & star crest!
    const heartPath = (c, scale, oy) => {
      c.beginPath();
      for (let i = 0; i <= 64; i++) {
        const t = (i / 64) * Math.PI * 2;
        const hx = cx + 16 * Math.pow(Math.sin(t), 3) * scale;
        const hy = cy + oy - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * scale;
        if (i === 0) c.moveTo(hx, hy);
        else c.lineTo(hx, hy);
      }
      c.closePath();
      c.stroke();
    };
    drawEmbossedStroke((c) => heartPath(c, 9.4, 24), 4.5);
    drawEmbossedStroke((c) => heartPath(c, 6.8, 22), 2.8);

    const drawText = (c, fill, ox, oy) => {
      c.save();
      c.fillStyle = fill;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'italic 700 58px Georgia, serif';
      c.fillText("'27", cx + ox, cy + 16 + oy);
      c.restore();
    };
    drawText(actx, pal.ink, 2, 3);
    drawText(actx, pal.sheen, 0, 0);
    drawText(bctx, '#ffffff', 0, 0);
  }

  const map = new THREE.CanvasTexture(alb);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

// 4. Porous Crystalline Fractured Wax Cross-Section Texture (Broken Shard Side Walls!)
function createFracturedWaxMaps(baseHex, speckHex, lightHex, seed = 311) {
  const size = 256;
  const alb = makeCanvas(size, size);
  const actx = alb.getContext('2d');
  const bmp = makeCanvas(size, size);
  const bctx = bmp.getContext('2d');
  const rng = createRng(seed);

  actx.fillStyle = baseHex;
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 950; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 1.2 + rng() * 5.2;
    const ry = 0.8 + rng() * 3.4;
    const ang = rng() * Math.PI;
    const pick = rng();

    actx.fillStyle = pick < 0.42 ? speckHex : (pick < 0.78 ? lightHex : 'rgba(255, 240, 200, 0.26)');
    actx.globalAlpha = 0.36 + rng() * 0.44;
    actx.beginPath();
    actx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
    actx.fill();

    const bv = pick < 0.45 ? 36 : 218;
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.55)`;
    bctx.beginPath();
    bctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
    bctx.fill();
  }
  actx.globalAlpha = 1;

  for (let i = 0; i < 60; i++) {
    const x = rng() * size;
    const y = rng() * size;
    actx.strokeStyle = 'rgba(255, 245, 224, 0.16)';
    actx.lineWidth = 1.1;
    actx.beginPath();
    actx.moveTo(x, y);
    actx.lineTo(x + (rng() - 0.5) * 34, y + (rng() - 0.5) * 24);
    actx.stroke();
  }

  const map = new THREE.CanvasTexture(alb);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bmp);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  return { map, bumpMap };
}

// 5. Engraved Brass "2027" Medallion Face Texture (Drawn Upright!)
function createRelic2027Texture() {
  const size = 512;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const cx = 256;
  const cy = 256;

  const rg = ctx.createRadialGradient(cx - 24, cy - 28, 22, cx, cy, 248);
  rg.addColorStop(0.0, '#fff9d6');
  rg.addColorStop(0.45, '#f5c758');
  rg.addColorStop(0.84, '#c7881f');
  rg.addColorStop(1.0, '#7d4f0c');
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = 'rgba(255, 250, 220, 0.36)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24);
    ctx.beginPath();
    ctx.moveTo(96, 0);
    ctx.lineTo(222, 0);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#fff6ca';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, 218, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#7c4c0a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, 198, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#502d04';
  ctx.font = '900 116px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('2027', cx + 3, cy + 9);

  ctx.fillStyle = '#fff9d8';
  ctx.fillText('2027', cx, cy + 4);

  ctx.font = '800 34px Georgia, serif';
  ctx.fillStyle = '#6c3e06';
  ctx.fillText('✦   ✦   ✦', cx, cy - 104);
  ctx.fillText('NEW YEAR', cx, cy + 108);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// 6. Soft Golden Glow Sprite
function createGlowTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
  g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.40, 'rgba(255,232,168,0.42)');
  g.addColorStop(1.0, 'rgba(255,198,110,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 7. Smooth Luminous Overhead Atelier Softbox Dome PMREM (NO Dark Zenith / NO Hard Reflection Seams!)
function createAtelierEnvMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();

  // Seamless equirectangular-like gradient studio dome canvas so flat 24K gold leaf reflects glowing warm light!
  const domeCanvas = makeCanvas(512, 256);
  const dctx = domeCanvas.getContext('2d');
  const vg = dctx.createLinearGradient(0, 0, 0, 256);
  vg.addColorStop(0.0, '#fff4dc'); // Luminous warm softbox zenith!
  vg.addColorStop(0.26, '#ffe0ab');
  vg.addColorStop(0.52, '#a87442');
  vg.addColorStop(0.76, '#381e10');
  vg.addColorStop(1.0, '#160a05');
  dctx.fillStyle = vg;
  dctx.fillRect(0, 0, 512, 256);

  // Soft studio highlight blooms (smooth radial gradients — ZERO sharp rectangular seam lines!)
  const blooms = [
    [130, 54, 120, 'rgba(255, 252, 240, 0.85)'],
    [375, 78, 100, 'rgba(255, 214, 148, 0.65)'],
    [256, 26, 160, 'rgba(255, 246, 224, 0.75)'],
  ];
  for (const [bx, by, br, col] of blooms) {
    const bg = dctx.createRadialGradient(bx, by, 4, bx, by, br);
    bg.addColorStop(0, col);
    bg.addColorStop(1, 'rgba(255,240,210,0)');
    dctx.fillStyle = bg;
    dctx.beginPath();
    dctx.arc(bx, by, br, 0, Math.PI * 2);
    dctx.fill();
  }

  const domeTex = new THREE.CanvasTexture(domeCanvas);
  domeTex.colorSpace = THREE.SRGBColorSpace;

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 20),
    new THREE.MeshBasicMaterial({ map: domeTex, side: THREE.BackSide })
  );
  s.add(dome);

  const rt = pmrem.fromScene(s, 0.04);
  domeTex.dispose();
  pmrem.dispose();
  return rt.texture;
}

export function createAtelierTextures(renderer) {
  const paper = createHandmadePaperMaps();
  return {
    walnutDesk: createWalnutDeskTexture(),
    paperMap: paper.map,
    paperBump: paper.bumpMap,
    foilCrests: {
      crimson27: createEmbossedFoilCrest('crimson27'),
      sapphireMoon: createEmbossedFoilCrest('sapphireMoon'),
      emeraldClover: createEmbossedFoilCrest('emeraldClover'),
      roseHeart: createEmbossedFoilCrest('roseHeart'),
    },
    fractureCrimson: createFracturedWaxMaps('#7a1c28', '#420a12', '#c84a58', 101),
    fractureSapphire: createFracturedWaxMaps('#1c3468', '#0c1836', '#4a74b8', 202),
    fractureEmerald: createFracturedWaxMaps('#185a3c', '#0a2e1e', '#469e74', 303),
    fractureRose: createFracturedWaxMaps('#a4485c', '#5e1e2e', '#e2889c', 404),
    relic2027: createRelic2027Texture(),
    glow: createGlowTexture(),
    envMap: createAtelierEnvMap(renderer),
  };
}
