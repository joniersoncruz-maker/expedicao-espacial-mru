import * as THREE from 'three';
import { getDistanceToTrail, getWalkableHeight } from './terrain.js';
import { SIGNS_DATA, CONVEYOR_STATIONS_DATA, CHALLENGES_DATA } from '../data/content.js';

function mulberry32(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createBoardTexture(title, subtitle, bgColor = '#0f172a', accentColor = '#06b6d4', textColor = '#f8fafc') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = accentColor;
  ctx.fillRect(10, 10, 492, 66);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle, 256, 44);

  ctx.fillStyle = textColor;
  ctx.font = 'bold 38px "Segoe UI", system-ui, sans-serif';
  const words = title.split(' ');
  let line1 = '';
  let line2 = '';
  for (const w of words) {
    if ((line1 + ' ' + w).trim().length <= 18) line1 = (line1 + ' ' + w).trim();
    else line2 = (line2 + ' ' + w).trim();
  }
  if (line2) {
    ctx.fillText(line1, 256, 134);
    ctx.fillText(line2, 256, 182);
  } else {
    ctx.fillText(line1, 256, 154);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFloatingBadgeSprite(text, borderColor = '#10b981') {
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');

  const r = 34;
  ctx.beginPath();
  ctx.moveTo(20 + r, 18);
  ctx.lineTo(380 - r, 18);
  ctx.quadraticCurveTo(380, 18, 380, 18 + r);
  ctx.lineTo(380, 94 - r);
  ctx.quadraticCurveTo(380, 94, 380 - r, 94);
  ctx.lineTo(20 + r, 94);
  ctx.quadraticCurveTo(20, 94, 20, 94 - r);
  ctx.lineTo(20, 18 + r);
  ctx.quadraticCurveTo(20, 18, 20 + r, 18);
  ctx.closePath();

  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = borderColor;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 200, 57);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.0, 0.85, 1);
  sprite.renderOrder = 5;
  return sprite;
}

function createGroundTriggerRing(radius, colorHex) {
  const group = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius - 0.16, radius, 40),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(radius - 0.16, 36),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.18
    })
  );
  fill.rotation.x = -Math.PI / 2;
  group.add(fill);

  const pulseRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.55, radius * 0.65, 32),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55
    })
  );
  pulseRing.rotation.x = -Math.PI / 2;
  pulseRing.position.y = 0.02;
  group.add(pulseRing);

  group.userData = { outerMat: outerRing.material, fillMat: fill.material, pulseRing };
  return group;
}

function createConveyorBeltTexture(lengthMeters, accentColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 512, 128);

  // Side accent stripes
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 12);
  ctx.fillRect(0, 116, 512, 12);

  // Numeric distance marks along the belt
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const steps = Math.round(lengthMeters / 20);
  for (let i = 0; i <= steps; i++) {
    const x = 30 + (i / steps) * 440;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x, 42);
    ctx.stroke();
    ctx.fillText(`${i * 20}m`, x, 82);
  }

  // Checkered finish line on right end
  for (let row = 0; row < 4; row++) {
    ctx.fillStyle = row % 2 === 0 ? '#ffffff' : '#0f172a';
    ctx.fillRect(486, 14 + row * 25, 18, 25);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSpaceshipModel(accentHex) {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xdbeaff, roughness: 0.28, metalness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.0
  });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.65, 2.2, 14), hullMat);
  body.rotation.x = Math.PI / 2;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.7), hullMat);
  wing.position.set(0, -0.05, -0.35);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.1, 0.12), accentMat);
  strip.position.set(0, -0.05, -0.68);
  ship.add(body, wing, strip);
  return ship;
}

/**
 * Constrói o planeta desconhecido semelhante a Marte com dunas, crateras, base espacial,
 * placas educativas, 2 pistas retas cronometradas e 9 placas de desafio.
 */
export function buildMarsPlanet(scene) {
  const animatedObjects = {
    colliders: [],
    pulseRings: [],
    floatingCrystals: [],
    conveyorBlocks: [],
    cruisingShips: []
  };

  // ==================== CÉU MARCIANO E ILUMINAÇÃO ====================
  scene.background = new THREE.Color(0x3a1826);
  scene.fog = new THREE.FogExp2(0x5c2729, 0.0105);

  const hemi = new THREE.HemisphereLight(0xffbfa0, 0x4b1d16, 1.12);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe5cc, 1.45);
  sun.position.set(42, 56, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.near = 5;
  sun.shadow.camera.far = 140;
  const d = 52;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x818cf8, 0.45);
  rim.position.set(-45, 24, -40);
  scene.add(rim);

  // Domo de céu crepuscular avermelhado estilo Marte
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 32;
  skyCanvas.height = 256;
  const sctx = skyCanvas.getContext('2d');
  const grad = sctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#0b0a22');
  grad.addColorStop(0.36, '#2e163b');
  grad.addColorStop(0.68, '#8c392e');
  grad.addColorStop(0.86, '#d96f43');
  grad.addColorStop(1.0, '#692a1e');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 32, 256);

  const skyTex = new THREE.CanvasTexture(skyCanvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(220, 24, 18),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
    )
  );

  // Estrelas no céu marciano
  const starCount = 1100;
  const sPos = new Float32Array(starCount * 3);
  const randSky = mulberry32(9001);
  for (let i = 0; i < starCount; i++) {
    const r = 155 + randSky() * 45;
    const theta = randSky() * Math.PI * 2;
    const phi = randSky() * Math.PI * 0.45;
    sPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    sPos[i * 3 + 1] = r * Math.cos(phi) + 12;
    sPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  scene.add(
    new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfff7e6, size: 1.2, transparent: true, opacity: 0.85, fog: false })
    )
  );

  // Planeta gigante com anéis no céu
  const bgPlanet = new THREE.Group();
  bgPlanet.position.set(-85, 58, -110);
  bgPlanet.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(18, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x633b96, emissive: 0x1f103d, roughness: 0.7, fog: false })
    )
  );
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(23, 35, 40),
    new THREE.MeshBasicMaterial({
      color: 0xffc082,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.46,
      fog: false
    })
  );
  ring.rotation.x = Math.PI / 2.5;
  ring.rotation.y = 0.25;
  bgPlanet.add(ring);
  scene.add(bgPlanet);

  // Lua rochosa no céu (estilo Fobos)
  const moon = new THREE.Mesh(
    new THREE.DodecahedronGeometry(7.5, 1),
    new THREE.MeshStandardMaterial({ color: 0xe2b29a, emissive: 0x3b1f18, roughness: 0.85, fog: false })
  );
  moon.position.set(92, 46, -82);
  scene.add(moon);

  // Partículas de poeira marciana flutuando suavemente
  const dustCount = 240;
  const dPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dPos[i * 3] = (randSky() - 0.5) * 90;
    dPos[i * 3 + 1] = 0.8 + randSky() * 14;
    dPos[i * 3 + 2] = (randSky() - 0.5) * 90;
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  const dustField = new THREE.Points(
    dGeo,
    new THREE.PointsMaterial({ color: 0xffba8a, size: 0.25, transparent: true, opacity: 0.52 })
  );
  scene.add(dustField);

  // ==================== TERRENO MARCIANO 3D ====================
  const size = 114;
  const segs = 114;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const cRust = new THREE.Color(0xc25130);
  const cOchre = new THREE.Color(0xd97343);
  const cCrater = new THREE.Color(0x82301f);
  const cTrail = new THREE.Color(0xeba66e);
  const cRidge = new THREE.Color(0x963a24);
  const tmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getWalkableHeight(x, z);
    posAttr.setY(i, y);

    const n = (Math.sin(x * 0.21) * Math.cos(z * 0.19) + 1) * 0.5;
    tmp.copy(cRust).lerp(cOchre, n);

    if (y < -0.25) tmp.lerp(cCrater, Math.min(1, (-y - 0.25) * 0.72));
    else if (y > 2.2) tmp.lerp(cRidge, Math.min(1, (y - 2.2) * 0.28));

    const trailDist = getDistanceToTrail(x, z);
    if (trailDist < 2.35) {
      tmp.lerp(cTrail, (1 - trailDist / 2.35) * 0.72);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.04,
      flatShading: true
    })
  );
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // ==================== BASE DE PESQUISA ALIENÍGENA (DOMO) ====================
  const bx = 7.8;
  const bz = 5.5;
  const by = getWalkableHeight(bx, bz);
  const baseGroup = new THREE.Group();
  baseGroup.position.set(bx, by, bz);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(4.1, 4.6, 0.6, 16),
    new THREE.MeshStandardMaterial({ color: 0x263452, metalness: 0.65, roughness: 0.35 })
  );
  pad.position.y = 0.25;
  baseGroup.add(pad);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3.3, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x38f3ff,
      emissive: 0x0f5d88,
      emissiveIntensity: 0.45,
      transparent: true,
      opacity: 0.48,
      roughness: 0.15
    })
  );
  dome.position.y = 0.5;
  baseGroup.add(dome);

  const domeWire = new THREE.Mesh(
    new THREE.SphereGeometry(3.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x8beeff, wireframe: true, transparent: true, opacity: 0.35 })
  );
  domeWire.position.y = 0.5;
  baseGroup.add(domeWire);

  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, 4.4, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.8, roughness: 0.25 })
  );
  mast.position.set(-2.5, 2.4, -1.5);
  const mastBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x34f5a5 })
  );
  mastBeacon.position.set(-2.5, 4.7, -1.5);
  baseGroup.add(mast, mastBeacon);

  const baseLabel = createFloatingBadgeSprite('🛸 Base Marciana MRU', '#38f3ff');
  baseLabel.position.set(0, 5.1, 0);
  baseGroup.add(baseLabel);
  scene.add(baseGroup);
  animatedObjects.colliders.push({ x: bx, z: bz, r: 4.3 });

  // ==================== ROCHAS MARCIANAS, MONTANHAS E CRISTAIS ====================
  const rand = mulberry32(4219);
  const rockMats = [
    new THREE.MeshStandardMaterial({ color: 0x913822, roughness: 0.9, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0xad482b, roughness: 0.88, flatShading: true }),
    new THREE.MeshStandardMaterial({ color: 0x6f2a1d, roughness: 0.92, flatShading: true })
  ];

  const forbidden = [
    { x: 0, z: 4, r: 6.5 },
    { x: bx, z: bz, r: 7.5 },
    ...SIGNS_DATA.map((p) => ({ x: p.position.x, z: p.position.z, r: 4.8 })),
    ...CHALLENGES_DATA.map((c) => ({ x: c.position.x, z: c.position.z, r: 4.8 })),
    ...CONVEYOR_STATIONS_DATA.map((s) => ({ x: s.position.x, z: s.position.z, r: 5.2 }))
  ];

  for (let i = 0; i < 64; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 10 + rand() * 34;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;

    if (getDistanceToTrail(x, z) < 3.6) continue;
    if (forbidden.some((f) => Math.hypot(x - f.x, z - f.z) < f.r)) continue;

    const y = getWalkableHeight(x, z);
    const scale = 0.7 + rand() * 1.8;
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(scale, 0),
      rockMats[i % rockMats.length]
    );
    rock.scale.set(1 + rand() * 0.5, 0.55 + rand() * 0.75, 1 + rand() * 0.5);
    rock.position.set(x, y + scale * 0.35, z);
    rock.rotation.set(rand() * 2, rand() * 3, rand() * 2);
    rock.castShadow = true;
    rock.receiveShadow = true;
    scene.add(rock);

    if (scale > 1.2) {
      animatedObjects.colliders.push({ x, z, r: scale * 0.85 });
    }
  }

  // Cadeia de montanhas avermelhadas no horizonte
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = 48 + (i % 3) * 3.5;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = getWalkableHeight(x, z);
    const h = 6.5 + (i % 5) * 2.5;
    const peak = new THREE.Mesh(
      new THREE.ConeGeometry(4.6 + (i % 3) * 1.8, h, 6),
      rockMats[i % rockMats.length]
    );
    peak.position.set(x, y + h * 0.35, z);
    peak.rotation.y = a;
    scene.add(peak);
  }

  // Cristais alienígenas bioluminescentes
  const crystalSpots = [
    { x: -20, z: -15, color: 0x38f3ff },
    { x: 20, z: -12, color: 0x34f5a5 },
    { x: 22, z: 20, color: 0xa855f7 },
    { x: -22, z: 18, color: 0xfbbf24 },
    { x: 35, z: 4, color: 0x38f3ff },
    { x: -34, z: -16, color: 0x34f5a5 },
    { x: 6, z: 34, color: 0xa855f7 },
    { x: -6, z: -36, color: 0x38f3ff }
  ];
  for (const cs of crystalSpots) {
    const g = new THREE.Group();
    g.position.set(cs.x, getWalkableHeight(cs.x, cs.z), cs.z);
    const cMat = new THREE.MeshStandardMaterial({
      color: cs.color,
      emissive: cs.color,
      emissiveIntensity: 0.9,
      roughness: 0.15
    });
    for (let k = 0; k < 3; k++) {
      const h = 1.15 + k * 0.5;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), cMat);
      crystal.scale.set(0.8, h / 0.5, 0.8);
      crystal.position.set((k - 1) * 0.55, h * 0.55, (k % 2 - 0.5) * 0.4);
      crystal.rotation.z = (k - 1) * 0.22;
      g.add(crystal);
    }
    scene.add(g);
  }

  // ==================== 5 PLACAS INFORMATIVAS ====================
  const signMap = new Map();
  for (const sign of SIGNS_DATA) {
    const y = getWalkableHeight(sign.position.x, sign.position.z);
    const g = new THREE.Group();
    g.position.set(sign.position.x, y, sign.position.z);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.2, 10), poleMat);
    pole.position.y = 1.1;
    pole.castShadow = true;
    g.add(pole);

    const boardTex = createBoardTexture(sign.shortLabel, '📘 PLACA INFORMATIVA', '#0f172a', '#0ea5e9', '#f8fafc');
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 1.2, 0.15),
      [
        poleMat, poleMat, poleMat, poleMat,
        new THREE.MeshBasicMaterial({ map: boardTex }),
        new THREE.MeshBasicMaterial({ map: boardTex })
      ]
    );
    board.position.y = 2.25;
    board.rotation.y = sign.rotationY || 0;
    board.castShadow = true;
    g.add(board);

    const ring = createGroundTriggerRing(2.0, '#38bdf8');
    ring.position.y = 0.08;
    g.add(ring);
    animatedObjects.pulseRings.push(ring);

    const badge = createFloatingBadgeSprite(`📘 ${sign.shortLabel}`, '#38bdf8');
    badge.position.y = 3.55;
    g.add(badge);

    scene.add(g);
    signMap.set(sign.id, { group: g, ring, badge });
  }

  // ==================== 3 ESTAÇÕES DE ESTEIRA HORIZONTAL (PRÁTICAS MRU) ====================
  const stationMap = new Map();
  for (const st of CONVEYOR_STATIONS_DATA) {
    const sy = getWalkableHeight(st.position.x, st.position.z);
    const g = new THREE.Group();
    g.position.set(st.position.x, sy, st.position.z);

    const machine = new THREE.Group();
    machine.rotation.y = st.rotationY || 0;
    g.add(machine);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.3 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: st.color,
      emissive: st.color,
      emissiveIntensity: 0.75,
      roughness: 0.25
    });

    // Support legs
    for (const lx of [-1.75, 1.75]) {
      for (const lz of [-0.45, 0.45]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.95, 8), frameMat);
        leg.position.set(lx, 0.48, lz);
        leg.castShadow = true;
        machine.add(leg);
      }
    }

    // Horizontal belt deck with numeric scale texture
    const beltTex = createConveyorBeltTexture(st.lengthMeters, st.color);
    const beltDeck = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.24, 1.25),
      [
        frameMat,
        frameMat,
        new THREE.MeshBasicMaterial({ map: beltTex }),
        frameMat,
        frameMat,
        frameMat
      ]
    );
    beltDeck.position.y = 1.02;
    beltDeck.castShadow = true;
    machine.add(beltDeck);

    // Rollers underneath
    for (let rx = -1.8; rx <= 1.81; rx += 0.9) {
      const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.32, 12), accentMat);
      roller.rotation.x = Math.PI / 2;
      roller.position.set(rx, 0.96, 0);
      machine.add(roller);
    }

    // Rectangular glowing block sliding on top of the 3D belt
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.48, 0.68),
      new THREE.MeshStandardMaterial({
        color: st.color,
        emissive: st.color,
        emissiveIntensity: 0.55,
        roughness: 0.25,
        metalness: 0.35
      })
    );
    block.position.set(-1.3, 1.38, 0);
    block.castShadow = true;
    machine.add(block);
    animatedObjects.conveyorBlocks.push({ mesh: block, phase: st.number * 1.4 });

    // Finish line arch at right end of belt
    const finishArch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 1.36), accentMat);
    finishArch.position.set(2.02, 1.55, 0);
    machine.add(finishArch);

    // Interactive ground trigger ring (slightly in front so alien walks right up to the station)
    const ring = createGroundTriggerRing(2.6, st.color);
    ring.position.y = 0.08;
    g.add(ring);
    animatedObjects.pulseRings.push(ring);

    const badge = createFloatingBadgeSprite(`⚙️ ${st.shortLabel} (${st.durationSeconds}s)`, st.color);
    badge.position.y = 3.25;
    g.add(badge);

    scene.add(g);
    stationMap.set(st.id, { group: g, ring, badge, data: st });
  }

  // ==================== 9 PLACAS DE DESAFIO (NÍVEL ÚNICO) ====================
  const challengeMap = new Map();
  for (const ch of CHALLENGES_DATA) {
    const y = getWalkableHeight(ch.position.x, ch.position.z);
    const g = new THREE.Group();
    g.position.set(ch.position.x, y, ch.position.z);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.28 });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 2.2, 8), frameMat);
    postL.position.set(-1.05, 1.1, 0);
    postL.castShadow = true;
    const postR = postL.clone();
    postR.position.x = 1.05;
    g.add(postL, postR);

    const shortTitle = ch.title.replace(/^Placa \d+:\s*/, '');
    const boardTex = createBoardTexture(shortTitle, `🎯 DESAFIO ${ch.number} / 9`, '#0f172a', ch.color, '#ffffff');
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 1.32, 0.16),
      [
        frameMat, frameMat, frameMat, frameMat,
        new THREE.MeshBasicMaterial({ map: boardTex }),
        new THREE.MeshBasicMaterial({ map: boardTex })
      ]
    );
    board.position.y = 2.25;
    board.castShadow = true;
    g.add(board);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: ch.color,
        emissive: ch.color,
        emissiveIntensity: 1.1,
        roughness: 0.15
      })
    );
    crystal.position.y = 3.5;
    g.add(crystal);
    animatedObjects.floatingCrystals.push({ mesh: crystal, baseY: 3.5, phase: ch.number });

    const ring = createGroundTriggerRing(2.2, ch.color);
    ring.position.y = 0.08;
    g.add(ring);
    animatedObjects.pulseRings.push(ring);

    const badge = createFloatingBadgeSprite(`🎯 Desafio ${ch.number}`, ch.color);
    badge.position.y = 4.35;
    g.add(badge);

    scene.add(g);
    challengeMap.set(ch.id, { group: g, crystal, ring, badge, data: ch });
  }

  // ==================== NAVES EM MRU NO CÉU MARCIANO ====================
  const shipColors = [0x38f3ff, 0xfbbf24];
  for (let i = 0; i < 2; i++) {
    const ship = createSpaceshipModel(shipColors[i]);
    ship.scale.setScalar(1.3);
    scene.add(ship);
    animatedObjects.cruisingShips.push({
      mesh: ship,
      axis: i === 0 ? 'x' : 'z',
      fixedCoord: i === 0 ? -16 : 20,
      height: 22 + i * 5,
      pos: -75 + i * 40,
      speed: 9 + i * 3
    });
  }

  return {
    animatedObjects,

    markSignRead(signId) {
      const entry = signMap.get(signId);
      if (!entry) return;
      entry.ring.userData.outerMat.color.set('#10b981');
      entry.ring.userData.fillMat.color.set('#10b981');
    },

    markStationCompleted(stationId) {
      const entry = stationMap.get(stationId);
      if (!entry) return;
      entry.ring.userData.outerMat.color.set('#10b981');
      entry.ring.userData.fillMat.color.set('#10b981');
      entry.group.remove(entry.badge);
      const doneBadge = createFloatingBadgeSprite(`✓ ${entry.data.shortLabel} Concluída`, '#10b981');
      doneBadge.position.y = 3.25;
      entry.group.add(doneBadge);
      entry.badge = doneBadge;
    },

    markChallengeCompleted(challengeId) {
      const entry = challengeMap.get(challengeId);
      if (!entry) return;
      entry.crystal.material.color.set('#fbbf24');
      entry.crystal.material.emissive.set('#fbbf24');
      entry.ring.userData.outerMat.color.set('#fbbf24');
      entry.ring.userData.fillMat.color.set('#fbbf24');

      entry.group.remove(entry.badge);
      const doneBadge = createFloatingBadgeSprite(`✓ Desafio ${entry.data.number} Concluído`, '#fbbf24');
      doneBadge.position.y = 4.35;
      entry.group.add(doneBadge);
      entry.badge = doneBadge;
    },

    update(elapsed, dt) {
      bgPlanet.rotation.y += dt * 0.03;
      dustField.rotation.y += dt * 0.025;

      for (const ring of animatedObjects.pulseRings) {
        const s = 0.85 + Math.sin(elapsed * 3.0) * 0.22;
        ring.userData.pulseRing.scale.set(s, s, 1);
      }

      for (const item of animatedObjects.floatingCrystals) {
        item.mesh.rotation.y += dt * 1.5;
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.5 + item.phase) * 0.16;
      }

      for (const blk of animatedObjects.conveyorBlocks) {
        const cycle = ((elapsed * 0.55 + blk.phase) % 1);
        blk.mesh.position.x = -1.55 + cycle * 3.1;
      }

      for (const cs of animatedObjects.cruisingShips) {
        cs.pos += cs.speed * dt;
        if (cs.pos > 85) cs.pos = -85;
        if (cs.axis === 'x') {
          cs.mesh.position.set(cs.pos, cs.height, cs.fixedCoord);
          cs.mesh.rotation.y = Math.PI / 2;
        } else {
          cs.mesh.position.set(cs.fixedCoord, cs.height, cs.pos);
          cs.mesh.rotation.y = 0;
        }
      }
    }
  };
}
