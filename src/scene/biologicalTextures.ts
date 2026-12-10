import * as THREE from 'three';

export interface BiologicalPBRMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Deterministic pseudo-random helper so procedural textures are reproducible
 * and never flicker across remounts.
 */
function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/**
 * Generates paired procedural Albedo, Bump, and Roughness CanvasTextures
 * depicting realistic organic biological membranes, lipid granularity, and cellular pores.
 */
export function createBiologicalMembraneMaps(options: {
  baseColor: string;
  secondaryColor: string;
  accentColor: string;
  seed: number;
  repeatX?: number;
  repeatY?: number;
  cellCount?: number;
  veinCount?: number;
}): BiologicalPBRMaps {
  const size = 256;
  const {
    baseColor,
    secondaryColor,
    accentColor,
    seed,
    repeatX = 3,
    repeatY = 2,
    cellCount = 340,
    veinCount = 18,
  } = options;

  // 1. Albedo Canvas
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;
  aCtx.fillStyle = baseColor;
  aCtx.fillRect(0, 0, size, size);

  // 2. Bump Canvas (grayscale heightfield)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // 3. Roughness Canvas (subtle wet/satin organic variation)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#707070';
  rCtx.fillRect(0, 0, size, size);

  // Organic lipid mosaic blobs & pores (tiled seamlessly via wrap offsets)
  const offsets = [
    [0, 0],
    [-size, 0],
    [size, 0],
    [0, -size],
    [0, size],
  ];

  for (let i = 0; i < cellCount; i++) {
    const cx = hash2d(i, 1, seed) * size;
    const cy = hash2d(i, 2, seed) * size;
    const radius = 3 + hash2d(i, 3, seed) * 14;
    const isBright = hash2d(i, 4, seed) > 0.45;

    for (const [ox, oy] of offsets) {
      const px = cx + ox;
      const py = cy + oy;
      if (px < -radius || px > size + radius || py < -radius || py > size + radius) continue;

      const grad = aCtx.createRadialGradient(px, py, radius * 0.1, px, py, radius);
      grad.addColorStop(0, isBright ? secondaryColor : accentColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      aCtx.globalAlpha = 0.22;
      aCtx.fillStyle = grad;
      aCtx.beginPath();
      aCtx.arc(px, py, radius, 0, Math.PI * 2);
      aCtx.fill();

      const bGrad = bCtx.createRadialGradient(px, py, radius * 0.1, px, py, radius);
      bGrad.addColorStop(0, isBright ? '#C8C8C8' : '#454545');
      bGrad.addColorStop(1, 'rgba(128,128,128,0)');
      bCtx.globalAlpha = 0.45;
      bCtx.fillStyle = bGrad;
      bCtx.beginPath();
      bCtx.arc(px, py, radius, 0, Math.PI * 2);
      bCtx.fill();

      rCtx.globalAlpha = 0.25;
      rCtx.fillStyle = isBright ? '#525252' : '#969696';
      rCtx.beginPath();
      rCtx.arc(px, py, radius * 0.75, 0, Math.PI * 2);
      rCtx.fill();
    }
  }

  // Subtle biological micro-fibrils / surface striations
  aCtx.globalAlpha = 0.12;
  bCtx.globalAlpha = 0.25;
  for (let i = 0; i < veinCount; i++) {
    const x0 = hash2d(i, 10, seed) * size;
    const y0 = hash2d(i, 11, seed) * size;
    const x1 = x0 + (hash2d(i, 12, seed) - 0.5) * 90;
    const y1 = y0 + (hash2d(i, 13, seed) - 0.5) * 90;
    const cx = (x0 + x1) * 0.5 + (hash2d(i, 14, seed) - 0.5) * 35;
    const cy = (y0 + y1) * 0.5 + (hash2d(i, 15, seed) - 0.5) * 35;

    aCtx.strokeStyle = accentColor;
    aCtx.lineWidth = 1.5;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.quadraticCurveTo(cx, cy, x1, y1);
    aCtx.stroke();

    bCtx.strokeStyle = '#A8A8A8';
    bCtx.lineWidth = 2.0;
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.quadraticCurveTo(cx, cy, x1, y1);
    bCtx.stroke();
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const map = configure(albedoCanvas, true);
  const bumpMap = configure(bumpCanvas, false);
  const roughnessMap = configure(roughCanvas, false);

  return {
    map,
    bumpMap,
    roughnessMap,
    dispose: () => {
      map.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
    },
  };
}

/**
 * Generates a soft radial grounded contact shadow texture (zero harsh circle edges).
 */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.05,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  grad.addColorStop(0, 'rgba(20, 38, 61, 0.24)');
  grad.addColorStop(0.5, 'rgba(20, 38, 61, 0.11)');
  grad.addColorStop(0.82, 'rgba(20, 38, 61, 0.03)');
  grad.addColorStop(1, 'rgba(20, 38, 61, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
