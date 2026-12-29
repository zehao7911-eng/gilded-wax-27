import * as THREE from '../vendor/three.module.min.js';

function makeRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Helper: Distance to a smooth closed polygon boundary (negative inside, positive outside)
function signedDistPolygon(px, pz, poly) {
  let minDistSq = Infinity;
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const [ax, az] = poly[i];
    const [bx, bz] = poly[j];
    // Ray casting even-odd inside test
    if ((az > pz) !== (bz > pz) && px < ((bx - ax) * (pz - az)) / (bz - az + 1e-12) + ax) {
      inside = !inside;
    }
    // Closest point on segment AB
    const abx = bx - ax;
    const abz = bz - az;
    const lenSq = abx * abx + abz * abz || 1e-8;
    const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
    const cx = ax + abx * t;
    const cz = az + abz * t;
    const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
    if (dSq < minDistSq) minDistSq = dSq;
  }
  const d = Math.sqrt(minDistSq);
  return inside ? -d : d;
}

// Smooth Parametric Heart Contour (96 exact smooth points — ZERO spikes!)
const HEART_POLY = (() => {
  const pts = [];
  const N = 96;
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3) * 0.098;
    const z = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.098 - 0.16;
    pts.push([x, z]);
  }
  return pts;
})();

// Smooth 4-Point Celestial Star Companion Polygon for Midnight Moon
const STAR_POLY = (() => {
  const pts = [];
  const cx = 1.02;
  const cz = 0.04;
  const N = 8;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = i % 2 === 0 ? 0.50 : 0.21;
    pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return pts;
})();

// ---------------------------------------------------------------------------
// 4 Iconic Sculptural Wax Seal Presets
// ---------------------------------------------------------------------------
export const SEAL_PRESETS = [
  {
    id: 'crimson27',
    name: "Royal '27 Seal",
    shortLabel: "'27",
    waxColor: 0x9b1226,
    waxEmissive: 0x2a0309,
    fractureKey: 'fractureCrimson',
    foilColor: 0xffdc7a,
    foilEmissive: 0x3b2404,
    foilMetalness: 0.78,
    foilRoughness: 0.24,
    pearlColors: [0xffe7a8, 0xf0be4e, 0xfff7e2, 0xc9223a],
    relicOffset: [0, 0],
    seed: 202701,
    sdf(x, z) {
      const r = Math.hypot(x, z);
      const ang = Math.atan2(z, x);
      // Organic hand-poured gently wavy wax medallion (plump, zero jagged teeth!)
      const edge = 1.56 + Math.sin(ang * 8) * 0.042 + Math.cos(ang * 5) * 0.025;
      return r - edge;
    },
    foilMask(x, z) {
      return Math.hypot(x, z) < 1.38;
    },
  },
  {
    id: 'sapphireMoon',
    name: 'Midnight Moon',
    shortLabel: 'Moon',
    waxColor: 0x16347a,
    waxEmissive: 0x050e2a,
    fractureKey: 'fractureSapphire',
    foilColor: 0xf0f6ff,
    foilEmissive: 0x1a263d,
    foilMetalness: 0.80,
    foilRoughness: 0.20,
    pearlColors: [0xf6faff, 0xcce0fc, 0xf9db84, 0x8fb5f6],
    relicOffset: [-0.88, 0.02], // Concealed 100% inside the thick crescent wax body until smashed!
    seed: 202702,
    sdf(x, z) {
      const outer = Math.hypot(x - 0.02, z) - 1.54;
      const cutout = -(Math.hypot(x - 0.84, z + 0.08) - 1.05);
      const crescent = Math.max(outer, cutout);
      const star = signedDistPolygon(x, z, STAR_POLY);
      return Math.min(crescent, star);
    },
    foilMask(x, z) {
      return this.sdf(x, z) < -0.06;
    },
  },
  {
    id: 'emeraldClover',
    name: 'Lucky Clover',
    shortLabel: 'Clover',
    waxColor: 0x0f6440,
    waxEmissive: 0x031f12,
    fractureKey: 'fractureEmerald',
    foilColor: 0xffc4a6,
    foilEmissive: 0x36180d,
    foilMetalness: 0.76,
    foilRoughness: 0.24,
    pearlColors: [0xffe5ce, 0xf6cc74, 0xe2f9e9, 0xeb9876],
    relicOffset: [0, 0],
    seed: 202703,
    sdf(x, z) {
      // Smooth plump 4-leaf clover (smooth union of 4 rounded lobes + core!)
      const d1 = Math.hypot(x - 0.66, z - 0.66) - 0.80;
      const d2 = Math.hypot(x + 0.66, z - 0.66) - 0.80;
      const d3 = Math.hypot(x - 0.66, z + 0.66) - 0.80;
      const d4 = Math.hypot(x + 0.66, z + 0.66) - 0.80;
      const dc = Math.hypot(x, z) - 0.72;
      return Math.min(d1, d2, d3, d4, dc);
    },
    foilMask(x, z) {
      return this.sdf(x, z) < -0.08;
    },
  },
  {
    id: 'roseHeart',
    name: 'Velvet Heart',
    shortLabel: 'Heart',
    waxColor: 0xb92f54,
    waxEmissive: 0x2b0612,
    fractureKey: 'fractureRose',
    foilColor: 0xffe5b0,
    foilEmissive: 0x38260e,
    foilMetalness: 0.76,
    foilRoughness: 0.23,
    pearlColors: [0xfff2d8, 0xfab8c8, 0xf6cf74, 0xffe2ea],
    relicOffset: [0, -0.06],
    seed: 202704,
    sdf(x, z) {
      // Exact Euclidean SDF to smooth 96-vertex parametric heart!
      return signedDistPolygon(x, z, HEART_POLY);
    },
    foilMask(x, z) {
      return this.sdf(x, z) < -0.07;
    },
  },
];

// ---------------------------------------------------------------------------
// 2D Convex Half-Plane Clipping (Sutherland-Hodgman)
// ---------------------------------------------------------------------------
function clipPolygonHalfPlane(poly, mx, mz, nx, nz) {
  if (!poly || poly.length < 3) return [];
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const da = (a[0] - mx) * nx + (a[1] - mz) * nz;
    const db = (b[0] - mx) * nx + (b[1] - mz) * nz;
    const inA = da <= 1e-6;
    const inB = db <= 1e-6;
    if (inA && inB) {
      out.push(b);
    } else if (inA && !inB) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    } else if (!inA && inB) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      out.push(b);
    }
  }
  return out;
}

function polygonAreaAndCentroid(poly) {
  let area2 = 0;
  let cx = 0;
  let cz = 0;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = poly[i];
    const [x1, z1] = poly[(i + 1) % n];
    const cross = x0 * z1 - x1 * z0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cz += (z0 + z1) * cross;
  }
  const area = Math.abs(area2) * 0.5;
  if (Math.abs(area2) < 1e-6) return { area: 0, cx: 0, cz: 0 };
  return { area, cx: cx / (3 * area2), cz: cz / (3 * area2) };
}

function insetPolygon(poly, cx, cz, insetDist) {
  return poly.map(([x, z]) => {
    const dx = x - cx;
    const dz = z - cz;
    const len = Math.hypot(dx, dz) || 1;
    const scale = Math.max(0.28, (len - insetDist) / len);
    return [dx * scale, dz * scale];
  });
}

// ---------------------------------------------------------------------------
// Ultra-Clean Smooth-Contour Ghost-Seed Voronoi Tessellation
// ---------------------------------------------------------------------------
function generateVoronoiCells(preset) {
  const rng = makeRng(preset.seed);
  const sdf = (x, z) => preset.sdf(x, z);
  const [rx0, rz0] = preset.relicOffset || [0, 0];

  const grad = (x, z) => {
    const e = 0.012;
    const gx = (sdf(x + e, z) - sdf(x - e, z)) / (2 * e);
    const gz = (sdf(x, z + e) - sdf(x, z - e)) / (2 * e);
    const len = Math.hypot(gx, gz) || 1;
    return [gx / len, gz / len];
  };

  const realSeeds = [];
  const ghostSeeds = [];

  // Dense contour discovery + strict Newton projection onto sdf = 0
  const contourCandidates = [];
  const step = 0.065;
  for (let x = -1.95; x <= 1.95; x += step) {
    for (let z = -1.95; z <= 1.95; z += step) {
      const d = sdf(x, z);
      if (Math.abs(d) < 0.048) {
        let px = x;
        let pz = z;
        for (let k = 0; k < 3; k++) {
          const dv = sdf(px, pz);
          const [nx, nz] = grad(px, pz);
          px -= nx * dv;
          pz -= nz * dv;
        }
        if (Math.abs(sdf(px, pz)) < 0.025) contourCandidates.push([px, pz]);
      }
    }
  }

  // Place dense outer ghost wall (spacing 0.16) so outer edges trace curves smoothly with ZERO spikes,
  // and spacious artisanal rim real seeds (spacing 0.34)!
  const ghostBoundary = [];
  const realRimBoundary = [];
  const ghostOffset = 0.11;
  const rimInset = 0.13;

  for (const [bx, bz] of contourCandidates) {
    let okG = true;
    for (const [ox, oz] of ghostBoundary) {
      if (Math.hypot(bx - ox, bz - oz) < 0.15) {
        okG = false;
        break;
      }
    }
    if (okG) {
      ghostBoundary.push([bx, bz]);
      const [nx, nz] = grad(bx, bz);
      const gx = bx + nx * ghostOffset;
      const gz = bz + nz * ghostOffset;
      if (sdf(gx, gz) > 0.04) ghostSeeds.push([gx, gz]);
    }

    let okR = true;
    for (const [ox, oz] of realRimBoundary) {
      if (Math.hypot(bx - ox, bz - oz) < 0.36) {
        okR = false;
        break;
      }
    }
    if (okR) {
      const [nx, nz] = grad(bx, bz);
      const rx = bx - nx * rimInset;
      const rz = bz - nz * rimInset;
      if (sdf(rx, rz) < -0.04) {
        realRimBoundary.push([bx, bz]);
        realSeeds.push([rx, rz]);
      }
    }
  }

  // Interior jittered hex seeds for chunky, tactile Voronoi slabs
  const hexR = 0.42;
  const hexH = hexR * Math.sqrt(3) * 0.5;
  let row = 0;
  for (let z = -1.65; z <= 1.65; z += hexH) {
    const xOff = (row % 2) * (hexR * 0.5);
    row++;
    for (let x = -1.65; x <= 1.65; x += hexR) {
      const jx = x + xOff + (rng() - 0.5) * 0.14;
      const jz = z + (rng() - 0.5) * 0.14;
      if (sdf(jx, jz) < -0.26) {
        let clear = true;
        for (const [ox, oz] of realSeeds) {
          if (Math.hypot(jx - ox, jz - oz) < 0.27) {
            clear = false;
            break;
          }
        }
        if (clear) realSeeds.push([jx, jz]);
      }
    }
  }

  const allClipSeeds = [...realSeeds, ...ghostSeeds];
  const cells = [];

  for (let i = 0; i < realSeeds.length; i++) {
    const [sx, sz] = realSeeds[i];
    const boxR = 2.2;
    let poly = [
      [sx - boxR, sz - boxR],
      [sx + boxR, sz - boxR],
      [sx + boxR, sz + boxR],
      [sx - boxR, sz + boxR],
    ];

    for (let j = 0; j < allClipSeeds.length; j++) {
      if (j === i) continue;
      const [ox, oz] = allClipSeeds[j];
      const dx = ox - sx;
      const dz = oz - sz;
      const dist = Math.hypot(dx, dz);
      if (dist < 1e-4) continue;
      const mx = (sx + ox) * 0.5;
      const mz = (sz + oz) * 0.5;
      poly = clipPolygonHalfPlane(poly, mx, mz, dx / dist, dz / dist);
      if (poly.length < 3) break;
    }

    if (poly.length < 3) continue;

    // Final safety clamp: pull any stray outer vertex cleanly onto sdf = 0 so ZERO spikes ever exist!
    poly = poly.map(([vx, vz]) => {
      let x = vx;
      let z = vz;
      for (let k = 0; k < 3; k++) {
        const d = sdf(x, z);
        if (d <= 0.008) break;
        const [nx, nz] = grad(x, z);
        x -= nx * d;
        z -= nz * d;
      }
      return [x, z];
    });

    const { area, cx, cz } = polygonAreaAndCentroid(poly);
    if (area < 0.025) continue;
    if (sdf(cx, cz) > 0.01) continue;

    // Ensure CCW winding in (x, z)
    let signed2 = 0;
    for (let k = 0; k < poly.length; k++) {
      const a = poly[k];
      const b = poly[(k + 1) % poly.length];
      signed2 += a[0] * b[1] - b[0] * a[1];
    }
    if (signed2 < 0) poly.reverse();

    cells.push({
      cx,
      cz,
      area,
      poly,
      isCenter: Math.hypot(cx - rx0, cz - rz0) < 0.78,
      hasFoil: preset.foilMask(cx, cz),
    });
  }

  return cells;
}

// Build extruded horizontal 3D mesh from local 2D polygon [(dx, dz)...]
// Optional world-space planar UVs project the bespoke embossed seal crest seamlessly across every Voronoi foil cap!
function buildCellGeometry(localPts, depth, bevelThickness, bevelSize, worldPlanarUVCenter = null) {
  const shapePts = localPts.slice().reverse();
  const shape = new THREE.Shape();
  shape.moveTo(shapePts[0][0], -shapePts[0][1]);
  for (let i = 1; i < shapePts.length; i++) {
    shape.lineTo(shapePts[i][0], -shapePts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevelThickness, 0);
  geo.computeVertexNormals();

  if (worldPlanarUVCenter) {
    const [cx, cz] = worldPlanarUVCenter;
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const span = 3.55;
    const half = span * 0.5;
    for (let k = 0; k < pos.count; k++) {
      const wx = cx + pos.getX(k);
      const wz = cz + pos.getZ(k);
      uv.setXY(k, (wx + half) / span, 1.0 - (wz + half) / span);
    }
    uv.needsUpdate = true;
  }

  return geo;
}

// ---------------------------------------------------------------------------
// Main 3D Macro Atelier Studio Builder
// ---------------------------------------------------------------------------
export function createAtelierWorld(scene, textures) {
  scene.background = new THREE.Color('#130905');
  scene.fog = new THREE.FogExp2('#130905', 0.036);
  scene.environment = textures.envMap;

  // --- Museum-Grade Studio Macro Lighting + Real PCFSoftShadowMap Shadows ---
  const hemi = new THREE.HemisphereLight(0xfff0d4, 0x2a1409, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff2da, 2.25);
  keyLight.position.set(-4.0, 9.2, 4.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2.0;
  keyLight.shadow.camera.far = 22.0;
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.8;
  keyLight.shadow.camera.bottom = -4.8;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.024;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xffbd6b, 1.15);
  rimLight.position.set(5.4, 4.4, -3.0);
  scene.add(rimLight);

  const relicLight = new THREE.PointLight(0xffd26e, 0.0, 5.2, 1.8);
  relicLight.position.set(0, 1.0, 0.1);
  scene.add(relicLight);

  // --- 1. Dark Espresso Walnut Desk Surface ---
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 26),
    new THREE.MeshStandardMaterial({
      map: textures.walnutDesk,
      roughness: 0.70,
      metalness: 0.05,
    })
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -0.34;
  desk.receiveShadow = true;
  scene.add(desk);

  // --- 2. Editorial Walnut Stationery Tray Group ---
  const trayGroup = new THREE.Group();
  trayGroup.rotation.y = -0.04;
  scene.add(trayGroup);

  const trayMat = new THREE.MeshStandardMaterial({
    color: 0x3f2214,
    roughness: 0.56,
    metalness: 0.10,
  });
  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe6b856,
    roughness: 0.28,
    metalness: 0.84,
  });

  // Compact luxury stationery tray so dark walnut desk + atelier props visibly frame the portrait edges!
  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(4.85, 0.24, 5.65), trayMat);
  trayBase.position.y = -0.18;
  trayBase.receiveShadow = true;
  trayBase.castShadow = true;
  trayGroup.add(trayBase);

  const rimH = 0.24;
  const rimThick = 0.20;
  const rims = [
    [4.85, rimH, rimThick, 0, -0.02, -2.78],
    [4.85, rimH, rimThick, 0, -0.02, 2.78],
    [rimThick, rimH, 5.76, -2.38, -0.02, 0],
    [rimThick, rimH, 5.76, 2.38, -0.02, 0],
  ];
  for (const [w, h, d, rx, ry, rz] of rims) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), trayMat);
    m.position.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    trayGroup.add(m);
  }

  for (const [cx, cz] of [[-2.35, -2.75], [2.35, -2.75], [-2.35, 2.75], [2.35, 2.75]]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.36), brassTrimMat);
    cap.position.set(cx, 0.115, cz);
    trayGroup.add(cap);
  }

  // --- 3. 3D Vertex-Wrinkled Handmade Cotton-Rag Stationery Paper ---
  const paperGeo = new THREE.PlaneGeometry(4.36, 5.10, 32, 32);
  paperGeo.rotateX(-Math.PI / 2);
  const posAttr = paperGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const r = Math.hypot(vx, vz);
    const edgeFactor = Math.min(1, Math.max(0, (r - 1.52) / 1.15));
    const fold1 = Math.sin(vx * 1.55 + vz * 1.05) * 0.042;
    const fold2 = Math.cos(vx * 2.2 - vz * 1.7) * 0.024;
    const cornerCurl = Math.pow(Math.max(0, r - 2.05), 2) * 0.042;
    posAttr.setY(i, 0.005 + edgeFactor * (fold1 + fold2 + cornerCurl));
  }
  paperGeo.computeVertexNormals();

  const paperMesh = new THREE.Mesh(
    paperGeo,
    new THREE.MeshStandardMaterial({
      map: textures.paperMap,
      bumpMap: textures.paperBump,
      bumpScale: 0.028,
      roughness: 0.88,
      metalness: 0.02,
    })
  );
  paperMesh.receiveShadow = true;
  trayGroup.add(paperMesh);

  // --- 4. Editorial Atelier Desk Side Props (Visibly Peeking Around the Tray Margins!) ---
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);

  // Antique brass melting spoon with glossy ruby wax pool resting right beside the left tray edge
  const spoonGroup = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x522514, roughness: 0.42, metalness: 0.08 });
  const spoonHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.09, 2.0, 14), handleMat);
  spoonHandle.rotation.z = Math.PI / 2;
  spoonHandle.position.set(-0.9, 0.08, 0);
  spoonHandle.castShadow = true;
  spoonGroup.add(spoonHandle);

  const spoonStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.72, 12), brassTrimMat);
  spoonStem.rotation.z = Math.PI / 2;
  spoonStem.position.set(0.32, 0.07, 0);
  spoonStem.castShadow = true;
  spoonGroup.add(spoonStem);

  const spoonBowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 18, 12, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
    brassTrimMat
  );
  spoonBowl.position.set(0.84, 0.16, 0);
  spoonBowl.castShadow = true;
  spoonGroup.add(spoonBowl);

  const spoonWax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.17, 0.06, 18),
    new THREE.MeshPhysicalMaterial({ color: 0x9b1226, roughness: 0.18, clearcoat: 1.0 })
  );
  spoonWax.position.set(0.84, 0.06, 0);
  spoonGroup.add(spoonWax);

  spoonGroup.position.set(-2.78, -0.06, 0.55);
  spoonGroup.rotation.y = 1.38;
  propsGroup.add(spoonGroup);

  // Folded crimson velvet ribbon + raw gold/crimson wax pellets on desk margin
  const ribbon = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.035, 3.0),
    new THREE.MeshStandardMaterial({ color: 0x6b1224, roughness: 0.76, metalness: 0.06 })
  );
  ribbon.position.set(-2.82, -0.22, -1.55);
  ribbon.rotation.y = 0.22;
  ribbon.receiveShadow = true;
  ribbon.castShadow = true;
  propsGroup.add(ribbon);

  const pelletGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.11, 6);
  const pelletMat = new THREE.MeshPhysicalMaterial({ color: 0xa4162b, roughness: 0.25, clearcoat: 0.95 });
  [[-2.74, -0.26, 2.05], [-2.98, -0.26, 2.38], [2.76, -0.26, -1.85], [2.88, -0.26, 1.92]].forEach(([px, py, pz], idx) => {
    const p = new THREE.Mesh(pelletGeo, idx >= 2 ? brassTrimMat : pelletMat);
    p.position.set(px, py, pz);
    p.rotation.y = idx * 0.9;
    p.castShadow = true;
    p.receiveShadow = true;
    propsGroup.add(p);
  });

  // --- 5. Hidden Embedded 3D "2027" Engraved Brass Relic Medallion (UPRIGHT!) ---
  const relicGroup = new THREE.Group();
  relicGroup.position.set(0, 0.015, 0);
  trayGroup.add(relicGroup);

  const relicBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf0c256,
    roughness: 0.24,
    metalness: 0.84,
    emissive: 0x3b2404,
    emissiveIntensity: 0.24,
  });
  const relicFaceMat = new THREE.MeshStandardMaterial({
    map: textures.relic2027,
    roughness: 0.26,
    metalness: 0.74,
    emissive: 0x452b05,
    emissiveIntensity: 0.20,
  });

  const relicCoin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.60, 0.072, 42),
    [relicBodyMat, relicFaceMat, relicBodyMat]
  );
  // Rotate +PI/2 so "2027 NEW YEAR" reads cleanly upright left-to-right facing the viewer!
  relicCoin.rotation.y = Math.PI / 2;
  relicCoin.position.y = 0.036;
  relicCoin.castShadow = true;
  relicCoin.receiveShadow = true;
  relicGroup.add(relicCoin);

  const relicRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.57, 0.032, 12, 42),
    relicBodyMat
  );
  relicRim.rotation.x = Math.PI / 2;
  relicRim.position.y = 0.068;
  relicGroup.add(relicRim);

  // Flat horizontal glow disc resting underneath the coin (ZERO intersection seam across the face!)
  const relicHaloMat = new THREE.MeshBasicMaterial({
    map: textures.glow,
    color: 0xffd778,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const relicHalo = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 2.15), relicHaloMat);
  relicHalo.rotation.x = -Math.PI / 2;
  relicHalo.position.y = 0.008;
  relicGroup.add(relicHalo);

  // --- 6. Animated Sculpted 3D Brass "'27" Seal Stamp (Polished Turned Brass Top!) ---
  const stampGroup = new THREE.Group();
  stampGroup.visible = false;
  stampGroup.position.set(0, 6.2, 0);
  trayGroup.add(stampGroup);

  const handlePts = [
    new THREE.Vector2(0.0, 0.36),
    new THREE.Vector2(0.24, 0.40),
    new THREE.Vector2(0.18, 0.74),
    new THREE.Vector2(0.32, 1.32),
    new THREE.Vector2(0.39, 1.92),
    new THREE.Vector2(0.34, 2.40),
    new THREE.Vector2(0.16, 2.64),
    new THREE.Vector2(0.0, 2.70),
  ];
  const stampHandle = new THREE.Mesh(
    new THREE.LatheGeometry(handlePts, 28),
    new THREE.MeshPhysicalMaterial({
      color: 0x592112,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.80,
      clearcoatRoughness: 0.20,
    })
  );
  stampHandle.castShadow = true;
  stampGroup.add(stampHandle);

  const stampCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.22, 24), brassTrimMat);
  stampCollar.position.y = 0.34;
  stampCollar.castShadow = true;
  stampGroup.add(stampCollar);

  // Solid polished antique brass shoulder on top, engraved 2027 die face ONLY on bottom!
  const stampDie = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.80, 0.26, 36),
    [relicBodyMat, relicBodyMat, relicFaceMat]
  );
  stampDie.position.y = 0.13;
  stampDie.castShadow = true;
  stampGroup.add(stampDie);

  const stampShoulderRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.022, 10, 36), brassTrimMat);
  stampShoulderRing.rotation.x = Math.PI / 2;
  stampShoulderRing.position.y = 0.262;
  stampGroup.add(stampShoulderRing);

  // --- 7. Solid 3D Crumbs & Shimmering 24K Gold-Leaf Flakes InstancedMesh Pool ---
  const MAX_PARTICLES = 240;
  const particleGeo = new THREE.DodecahedronGeometry(0.044, 0);
  const particleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.52,
  });
  const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, MAX_PARTICLES);
  particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  particleMesh.castShadow = true;
  particleMesh.receiveShadow = true;
  trayGroup.add(particleMesh);

  const particles = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      active: false,
      x: 0, y: -10, z: 0,
      vx: 0, vy: 0, vz: 0,
      rx: 0, ry: 0, rz: 0,
      vrx: 0, vry: 0, vrz: 0,
      sx: 1, sy: 1, sz: 1,
      life: 0, maxLife: 1,
      settled: false,
    });
    dummy.position.set(0, -10, 0);
    dummy.scale.set(0.001, 0.001, 0.001);
    dummy.updateMatrix();
    particleMesh.setMatrixAt(i, dummy.matrix);
    particleMesh.setColorAt(i, tmpColor.setHex(0xffdc7a));
  }
  particleMesh.instanceMatrix.needsUpdate = true;
  if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  let particleCursor = 0;

  function spawnParticles(x, y, z, count, colorHex, isFoil = false) {
    for (let i = 0; i < count; i++) {
      const idx = particleCursor;
      const p = particles[idx];
      particleCursor = (particleCursor + 1) % MAX_PARTICLES;
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.65 + Math.random() * 2.2;
      p.active = true;
      p.settled = false;
      p.x = x + (Math.random() - 0.5) * 0.22;
      p.y = y + Math.random() * 0.14;
      p.z = z + (Math.random() - 0.5) * 0.22;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.6 + Math.random() * 2.6;
      p.vz = Math.sin(ang) * spd;
      p.rx = Math.random() * Math.PI * 2;
      p.ry = Math.random() * Math.PI * 2;
      p.rz = Math.random() * Math.PI * 2;
      p.vrx = (Math.random() - 0.5) * 14;
      p.vry = (Math.random() - 0.5) * 14;
      p.vrz = (Math.random() - 0.5) * 14;
      const baseScale = isFoil ? 0.72 + Math.random() * 1.08 : 0.58 + Math.random() * 1.0;
      p.sx = baseScale * (isFoil ? 1.45 : 1.0);
      p.sy = baseScale * (isFoil ? 0.16 : 0.75);
      p.sz = baseScale * (isFoil ? 1.22 : 0.95);
      p.life = 0;
      p.maxLife = 4.5 + Math.random() * 4.5;
      tmpColor.setHex(colorHex);
      if (!isFoil) tmpColor.offsetHSL((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.08);
      particleMesh.setColorAt(idx, tmpColor);
    }
    if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;
  }

  function clearParticles() {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      particles[i].active = false;
      dummy.position.set(0, -10, 0);
      dummy.scale.set(0.001, 0.001, 0.001);
      dummy.updateMatrix();
      particleMesh.setMatrixAt(i, dummy.matrix);
    }
    particleMesh.instanceMatrix.needsUpdate = true;
  }

  function updateParticles(dt) {
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        dummy.position.set(0, -10, 0);
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        particleMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      if (!p.settled) {
        p.vy -= 10.5 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;

        const floorY = 0.032;
        if (p.y < floorY) {
          p.y = floorY;
          p.vy = -p.vy * 0.28;
          p.vx *= 0.62;
          p.vz *= 0.62;
          p.vrx *= 0.5;
          p.vry *= 0.5;
          p.vrz *= 0.5;
          if (Math.abs(p.vy) < 0.22 && Math.hypot(p.vx, p.vz) < 0.14) p.settled = true;
        }
        if (Math.abs(p.x) > 2.02) {
          p.x = Math.sign(p.x) * 2.02;
          p.vx = -p.vx * 0.4;
        }
        if (Math.abs(p.z) > 2.38) {
          p.z = Math.sign(p.z) * 2.38;
          p.vz = -p.vz * 0.4;
        }
      }

      const remain = Math.max(0, 1 - Math.max(0, (p.life - (p.maxLife - 0.65)) / 0.65));
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.rx, p.ry, p.rz);
      dummy.scale.set(
        Math.max(0.001, p.sx * remain),
        Math.max(0.001, p.sy * remain),
        Math.max(0.001, p.sz * remain)
      );
      dummy.updateMatrix();
      particleMesh.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) particleMesh.instanceMatrix.needsUpdate = true;
  }

  function joltParticles(strength = 1.0) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particles[i];
      if (!p.active) continue;
      p.settled = false;
      p.vy += (1.8 + Math.random() * 2.1) * strength;
      p.vx += (Math.random() - 0.5) * 2.2 * strength;
      p.vz += (Math.random() - 0.5) * 2.2 * strength;
    }
  }

  // --- 8. Dynamic Destructible Dual-Layer Voronoi Wax + Embossed Hammered Foil Seal ---
  const sealGroup = new THREE.Group();
  trayGroup.add(sealGroup);

  const pearlGeo = new THREE.SphereGeometry(0.068, 16, 12);
  let activeDisposables = [];

  function disposeCurrentSeal() {
    while (sealGroup.children.length > 0) {
      sealGroup.remove(sealGroup.children[0]);
    }
    for (const d of activeDisposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    activeDisposables = [];
    clearParticles();
  }

  function buildSeal(presetIndex) {
    disposeCurrentSeal();
    const preset = SEAL_PRESETS[presetIndex] || SEAL_PRESETS[0];
    const rng = makeRng(preset.seed + 77);
    const fracture = textures[preset.fractureKey];
    const crest = textures.foilCrests[preset.id];

    fracture.map.repeat.set(1.5, 1.5);
    fracture.bumpMap.repeat.set(1.5, 1.5);

    const waxTopMat = new THREE.MeshPhysicalMaterial({
      color: preset.waxColor,
      emissive: preset.waxEmissive,
      roughness: 0.18,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
      bumpMap: fracture.bumpMap,
      bumpScale: 0.004,
    });

    const waxSideMat = new THREE.MeshStandardMaterial({
      map: fracture.map,
      bumpMap: fracture.bumpMap,
      bumpScale: 0.046,
      roughness: 0.84,
      metalness: 0.02,
    });

    // Luminous Hand-Hammered Embossed Metallic Leaf Material (Reflects Warm Softbox Zenith!)
    const foilTopMat = new THREE.MeshPhysicalMaterial({
      map: crest.map,
      bumpMap: crest.bumpMap,
      bumpScale: 0.032,
      color: 0xffffff,
      emissive: preset.foilEmissive,
      emissiveIntensity: 0.42,
      metalness: preset.foilMetalness,
      roughness: preset.foilRoughness,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    });

    const foilEdgeMat = new THREE.MeshStandardMaterial({
      color: preset.foilColor,
      emissive: preset.foilEmissive,
      emissiveIntensity: 0.35,
      metalness: 0.84,
      roughness: 0.28,
    });

    const pearlMats = preset.pearlColors.map((hex) =>
      new THREE.MeshPhysicalMaterial({
        color: hex,
        roughness: 0.14,
        metalness: 0.60,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );

    activeDisposables.push(waxTopMat, waxSideMat, foilTopMat, foilEdgeMat, ...pearlMats);

    const cells = generateVoronoiCells(preset);
    const waxShards = [];
    const foilCaps = [];
    const pearls = [];

    const WAX_BASE_Y = 0.045;
    const WAX_DEPTH = 0.255;
    const WAX_BEVEL = 0.036;
    const FOIL_BASE_Y = WAX_BASE_Y + WAX_DEPTH + WAX_BEVEL * 2 + 0.004;
    const FOIL_DEPTH = 0.032;
    const FOIL_BEVEL = 0.010;

    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const localWaxPts = insetPolygon(cell.poly, cell.cx, cell.cz, 0.006);
      const waxGeo = buildCellGeometry(localWaxPts, WAX_DEPTH, WAX_BEVEL, 0.017);
      activeDisposables.push(waxGeo);

      const waxMesh = new THREE.Mesh(waxGeo, [waxTopMat, waxSideMat]);
      waxMesh.position.set(cell.cx, WAX_BASE_Y, cell.cz);
      waxMesh.castShadow = true;
      waxMesh.receiveShadow = true;
      sealGroup.add(waxMesh);

      const shard = {
        id: i,
        mesh: waxMesh,
        homeX: cell.cx,
        homeY: WAX_BASE_Y,
        homeZ: cell.cz,
        x: cell.cx,
        y: WAX_BASE_Y,
        z: cell.cz,
        vx: 0, vy: 0, vz: 0,
        rx: 0, ry: 0, rz: 0,
        vrx: 0, vry: 0, vrz: 0,
        state: 'intact',
        squish: 0,
        isCenter: cell.isCenter,
        foil: null,
        ornaments: [],
      };
      waxMesh.userData.shard = shard;
      waxShards.push(shard);

      if (cell.hasFoil) {
        const localFoilPts = insetPolygon(cell.poly, cell.cx, cell.cz, 0.016);
        // Project world-XZ planar UVs so embossed "27" / constellations / botanical veins span seamlessly!
        const foilGeo = buildCellGeometry(localFoilPts, FOIL_DEPTH, FOIL_BEVEL, 0.010, [cell.cx, cell.cz]);
        activeDisposables.push(foilGeo);

        const foilMesh = new THREE.Mesh(foilGeo, [foilTopMat, foilEdgeMat]);
        foilMesh.position.set(cell.cx, FOIL_BASE_Y, cell.cz);
        foilMesh.castShadow = true;
        foilMesh.receiveShadow = true;
        sealGroup.add(foilMesh);

        const cap = {
          id: i,
          mesh: foilMesh,
          parentShard: shard,
          x: cell.cx,
          y: FOIL_BASE_Y,
          z: cell.cz,
          vx: 0, vy: 0, vz: 0,
          rx: 0, ry: 0, rz: 0,
          vrx: 0, vry: 0, vrz: 0,
          state: 'attached',
        };
        foilMesh.userData.foilCap = cap;
        shard.foil = cap;
        foilCaps.push(cap);
      }

      // Place single cleanly centered luxury pearls on rim/accent cells (ZERO pearl overlap!)
      const dist = Math.hypot(cell.cx, cell.cz);
      const isOuterAccent = presetIndex === 0 ? dist > 1.08 : !cell.isCenter && i % 2 === 0;
      if (isOuterAccent && rng() > 0.25) {
        const mat = pearlMats[i % pearlMats.length];
        const pMesh = new THREE.Mesh(pearlGeo, mat);
        const py = (cell.hasFoil ? FOIL_BASE_Y + FOIL_DEPTH + FOIL_BEVEL * 2 : WAX_BASE_Y + WAX_DEPTH + WAX_BEVEL * 2) + 0.048;
        const s = 0.82 + rng() * 0.36;
        pMesh.scale.setScalar(s);
        pMesh.position.set(cell.cx, py, cell.cz);
        pMesh.castShadow = true;
        pMesh.receiveShadow = true;
        sealGroup.add(pMesh);

        const pearl = {
          mesh: pMesh,
          parentShard: shard,
          offX: 0,
          offZ: 0,
          radius: 0.068 * s,
          x: cell.cx,
          y: py,
          z: cell.cz,
          vx: 0, vy: 0, vz: 0,
          detached: false,
        };
        shard.ornaments.push(pearl);
        pearls.push(pearl);
      }
    }

    // Position the hidden engraved 2027 brass medallion strictly beneath the solid body of each preset!
    const [rx0, rz0] = preset.relicOffset || [0, 0];
    relicGroup.position.set(rx0, 0.015, rz0);
    relicGroup.rotation.set(0, 0, 0);
    relicGroup.scale.setScalar(presetIndex === 1 ? 0.60 : 1.0);
    relicHaloMat.opacity = 0;
    relicLight.position.set(rx0, 1.0, rz0);
    relicLight.intensity = 0;

    return {
      preset,
      waxShards,
      foilCaps,
      pearls,
      pearlMats,
      relicHome: { x: rx0, z: rz0 },
    };
  }

  function spawnGildPearls(pearls, pearlMats, count = 18) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * 1.5;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const py = 2.6 + Math.random() * 1.9;
      const s = 0.72 + Math.random() * 0.45;
      const mat = pearlMats[i % pearlMats.length];
      const pMesh = new THREE.Mesh(pearlGeo, mat);
      pMesh.scale.setScalar(s);
      pMesh.position.set(px, py, pz);
      pMesh.castShadow = true;
      pMesh.receiveShadow = true;
      sealGroup.add(pMesh);

      pearls.push({
        mesh: pMesh,
        parentShard: null,
        offX: 0,
        offZ: 0,
        radius: 0.068 * s,
        x: px,
        y: py,
        z: pz,
        vx: (Math.random() - 0.5) * 0.8,
        vy: -0.5 - Math.random() * 1.2,
        vz: (Math.random() - 0.5) * 0.8,
        detached: true,
      });
    }
  }

  return {
    trayGroup,
    sealGroup,
    paperMesh,
    relicGroup,
    relicHaloMat,
    relicLight,
    stampGroup,
    buildSeal,
    spawnGildPearls,
    spawnParticles,
    updateParticles,
    joltParticles,
    clearParticles,
  };
}
