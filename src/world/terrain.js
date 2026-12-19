/**
 * Funções determinísticas do relevo marciano, crateras, colinas e trilhas do planeta desconhecido.
 * Todas as posições (extraterrestre, rochas, placas, câmera) consultam este módulo para altura exata.
 */

export const WORLD_RADIUS = 46;

export const CRATERS = [
  { x: -24, z: -18, r: 7.2, depth: 1.3 },
  { x: 22, z: -16, r: 8.2, depth: 1.45 },
  { x: 18, z: 22, r: 7.4, depth: 1.25 },
  { x: -22, z: 22, r: 6.8, depth: 1.2 },
  { x: 0, z: 33, r: 5.8, depth: 1.0 }
];

// Trilhas marcianas conectando a Base Central, as 5 Placas Informativas, as 3 Estações de Esteira e os 9 Desafios
export const TRAIL_SEGMENTS = [
  // Praça central até o setor norte (Placas e desafios 1, 2, 3)
  [{ x: 0, z: 4 }, { x: 0, z: -8 }, { x: -12, z: -15 }, { x: -14, z: -29 }],
  [{ x: 0, z: -8 }, { x: 12, z: -14 }, { x: 14, z: -28 }],
  [{ x: -14, z: -29 }, { x: 0, z: -34 }, { x: 14, z: -28 }],
  // Acesso à Estação de Esteira Alfa (noroeste)
  [{ x: -20, z: -10 }, { x: -12, z: -15 }],
  [{ x: -20, z: -10 }, { x: -16, z: 4 }],
  // Setor leste (Desafios 4, 5 e Estação de Esteira Beta)
  [{ x: 0, z: 4 }, { x: 14, z: 2 }, { x: 28, z: -4 }, { x: 31, z: 12 }],
  [{ x: 14, z: 2 }, { x: 20, z: 12 }, { x: 31, z: 12 }],
  // Setor sul (Desafios 6, 7 e Estação de Esteira Gama)
  [{ x: 0, z: 4 }, { x: 0, z: 18 }, { x: 14, z: 28 }],
  [{ x: 0, z: 18 }, { x: -8, z: 16 }, { x: -14, z: 28 }],
  // Setor oeste (Desafios 8 e 9)
  [{ x: 0, z: 4 }, { x: -16, z: 4 }, { x: -30, z: -2 }, { x: -30, z: 14 }, { x: -14, z: 28 }]
];

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  let t = lenSq > 0 ? (wx * vx + wz * vz) / lenSq : 0;
  t = Math.max(0, Math.min(1, t));
  const projX = ax + t * vx;
  const projZ = az + t * vz;
  return Math.hypot(px - projX, pz - projZ);
}

export function getDistanceToTrail(x, z) {
  let minDist = 999;
  for (const poly of TRAIL_SEGMENTS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const d = distToSegment(x, z, poly[i].x, poly[i].z, poly[i + 1].x, poly[i + 1].z);
      if (d < minDist) minDist = d;
    }
  }
  return minDist;
}

/**
 * Altura exata caminhável do terreno marciano (dunas suaves, crateras e colinas avermelhadas).
 */
export function getWalkableHeight(x, z) {
  let h =
    Math.sin(x * 0.072) * Math.cos(z * 0.068) * 0.78 +
    Math.sin(x * 0.14 - z * 0.11) * 0.24;

  // Planície suave na Base Central e na Pista Retilínea Alfa
  const centerFlat = Math.exp(-(x * x + z * z) / 145);
  h *= 1 - centerFlat * 0.82;

  const trackFlat = Math.exp(-((x + 21) * (x + 21) + (z + 10) * (z + 10)) / 95);
  h *= 1 - trackFlat * 0.75;

  // Monte Rubro (colina suave no setor leste)
  const dxE = x - 34;
  const dzE = z - 3;
  h += 3.1 * Math.exp(-(dxE * dxE + dzE * dzE) / 230);

  // Planalto Rochoso a noroeste
  const dxNW = x + 32;
  const dzNW = z + 26;
  h += 2.3 * Math.exp(-(dxNW * dxNW + dzNW * dzNW) / 190);

  // Crateras marcianas suaves
  for (const c of CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r * 1.45) {
      const norm = d / c.r;
      if (norm < 1.0) {
        h -= c.depth * Math.cos(norm * Math.PI * 0.5) * 0.7;
      } else {
        const rim = 1 - (norm - 1.0) / 0.45;
        h += c.depth * 0.22 * rim * rim;
      }
    }
  }

  // Borda montanhosa natural do horizonte
  const r = Math.hypot(x, z);
  if (r > 40) {
    const edgeT = (r - 40) / 11;
    h += edgeT * edgeT * 4.8;
  }

  return h;
}
