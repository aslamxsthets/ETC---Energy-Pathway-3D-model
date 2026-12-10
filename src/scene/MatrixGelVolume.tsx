import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();
const _tan = new THREE.Vector3();

/**
 * Shared 2D contour of the meandering inner mitochondrial membrane (cristae folds).
 * X spans [-3.95, 3.95], Y (mapped to 3D Z) spans [-1.58, 1.60].
 */
export function createCristaeContourShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-3.95, 0);
  shape.bezierCurveTo(-3.95, 1.35, -3.1, 1.55, -2.55, 1.52);
  shape.lineTo(-2.35, 0.38);
  shape.bezierCurveTo(-2.35, 0.14, -2.0, 0.14, -2.0, 0.38);
  shape.lineTo(-1.82, 1.55);
  shape.lineTo(-1.18, 1.58);
  shape.lineTo(-0.98, 0.28);
  shape.bezierCurveTo(-0.98, 0.04, -0.6, 0.04, -0.6, 0.28);
  shape.lineTo(-0.42, 1.6);
  shape.lineTo(0.45, 1.58);
  shape.lineTo(0.65, 0.32);
  shape.bezierCurveTo(0.65, 0.08, 1.02, 0.08, 1.02, 0.32);
  shape.lineTo(1.2, 1.54);
  shape.lineTo(2.05, 1.48);
  shape.lineTo(2.22, 0.44);
  shape.bezierCurveTo(2.22, 0.22, 2.54, 0.22, 2.54, 0.44);
  shape.lineTo(2.68, 1.36);
  shape.bezierCurveTo(3.45, 1.25, 3.95, 0.85, 3.95, 0);
  shape.bezierCurveTo(3.95, -0.85, 3.45, -1.28, 2.65, -1.38);
  shape.lineTo(2.1, -1.48);
  shape.lineTo(1.88, -0.36);
  shape.bezierCurveTo(1.88, -0.14, 1.54, -0.14, 1.54, -0.36);
  shape.lineTo(1.32, -1.54);
  shape.lineTo(0.28, -1.58);
  shape.lineTo(0.06, -0.24);
  shape.bezierCurveTo(0.06, -0.02, -0.3, -0.02, -0.3, -0.24);
  shape.lineTo(-0.5, -1.58);
  shape.lineTo(-1.52, -1.54);
  shape.lineTo(-1.72, -0.4);
  shape.bezierCurveTo(-1.72, -0.16, -2.08, -0.16, -2.08, -0.4);
  shape.lineTo(-2.26, -1.48);
  shape.bezierCurveTo(-3.15, -1.42, -3.95, -1.05, -3.95, 0);
  return shape;
}

/**
 * Evenly samples the closed 2D cristae contour and guarantees counter-clockwise winding
 * in (x, y2d) space so outward/inward normals are always consistent.
 */
function sampleClosedContour(shape: THREE.Shape, count = 240): THREE.Vector2[] {
  const raw = shape.getSpacedPoints(count);
  // Drop duplicated closing point
  const pts = raw.length > 1 && raw[0].distanceTo(raw[raw.length - 1]) < 1e-4 ? raw.slice(0, -1) : raw;

  // Compute signed area (shoelace)
  let area2 = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    area2 += a.x * b.y - b.x * a.y;
  }
  if (area2 < 0) {
    pts.reverse();
  }
  return pts;
}

/**
 * Builds a hollow, continuous 3D inner-membrane ribbon wall with rounded cutaway top rim,
 * opening up the interior so the 3D mitochondrial matrix and thick flowing gel are fully visible.
 */
export function buildCristaeWallGeometry(shape: THREE.Shape): THREE.BufferGeometry {
  const pts = sampleClosedContour(shape, 260);
  const n = pts.length;

  // Compute smooth outward normals in 2D (for CCW polygon, outward normal is (dy, -dx))
  const normals: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const len = Math.hypot(tx, ty) || 1;
    normals.push(new THREE.Vector2(ty / len, -tx / len));
  }

  // Smooth normals slightly to prevent pinches at cristae turns
  const smoothNormals: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const p1 = normals[(i - 1 + n) % n];
    const p2 = normals[i];
    const p3 = normals[(i + 1) % n];
    const nx = p1.x * 0.25 + p2.x * 0.5 + p3.x * 0.25;
    const ny = p1.y * 0.25 + p2.y * 0.5 + p3.y * 0.25;
    const len = Math.hypot(nx, ny) || 1;
    smoothNormals.push(new THREE.Vector2(nx / len, ny / len));
  }

  // Cross-section profile around the membrane wall (offset along outward normal, height y)
  // Rounded biological cutaway lip at top (+0.45), descending smoothly into the chamber floor (-0.84)
  const halfT = 0.058;
  const profile: Array<[number, number]> = [
    [-halfT, -0.84], // inner bottom
    [-halfT, 0.34], // inner wall upper
    [-halfT * 0.65, 0.44], // inner bevel
    [0, 0.475], // top crest
    [halfT * 0.65, 0.44], // outer bevel
    [halfT, 0.34], // outer wall upper
    [halfT, -0.84], // outer bottom
    [0, -0.88], // bottom keel
  ];
  const pLen = profile.length;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cumulative arc length for seamless UVs
  let totalArc = 0;
  const arcs: number[] = [0];
  for (let i = 1; i <= n; i++) {
    totalArc += pts[i % n].distanceTo(pts[i - 1]);
    arcs.push(totalArc);
  }

  for (let i = 0; i <= n; i++) {
    const idx = i % n;
    const p = pts[idx];
    const nm = smoothNormals[idx];
    const u = (arcs[i] / totalArc) * 10;

    // Bowl depth follows elliptical mitochondrion underside
    const radialNorm = Math.min(1, Math.hypot(p.x / 4.05, p.y / 1.65));
    const bottomDrop = (1 - radialNorm * radialNorm) * 0.24;

    for (let j = 0; j <= pLen; j++) {
      const [off, py] = profile[j % pLen];
      const wx = p.x + nm.x * off;
      const wz = p.y + nm.y * off;
      const wy = py < 0 ? py - bottomDrop : py;
      positions.push(wx, wy, wz);
      uvs.push(u, j / pLen);
    }
  }

  const stride = pLen + 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < pLen; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Exact 2D point-in-polygon raycast test.
 */
function isInsidePolygon(x: number, y: number, poly: THREE.Vector2[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Unsigned minimum distance from (x, y) to the closed polygon boundary.
 */
function distToPolygon(x: number, y: number, poly: THREE.Vector2[]): number {
  let minD2 = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const ax = poly[j].x;
    const ay = poly[j].y;
    const bx = poly[i].x;
    const by = poly[i].y;
    const abx = bx - ax;
    const aby = by - ay;
    const len2 = abx * abx + aby * aby + 1e-12;
    const t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / len2));
    const px = ax + abx * t;
    const py = ay + aby * t;
    const d2 = (x - px) * (x - px) + (y - py) * (y - py);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

/**
 * Builds two matching finely-subdivided 3D geometries strictly conforming to the meandering
 * inner mitochondrial matrix chamber:
 *  1. `gelSurfaceGeo`: Thick viscous 3D gel top + curved meniscus edge (high-res grid so GPU vertex waves roll organically!)
 *  2. `chamberFloorGeo`: Cupped organic inner-membrane floor directly underneath the translucent gel volume.
 */
function buildMatrixVolumeGeometries(shape: THREE.Shape) {
  const poly = sampleClosedContour(shape, 200);
  const cols = 96;
  const rows = 48;
  const xMin = -3.96;
  const xMax = 3.96;
  const zMin = -1.6;
  const zMax = 1.6;
  const dx = (xMax - xMin) / cols;
  const dz = (zMax - zMin) / rows;

  const insideMask = new Uint8Array((cols + 1) * (rows + 1));
  const edgeDists = new Float32Array((cols + 1) * (rows + 1));

  for (let r = 0; r <= rows; r++) {
    const z = zMin + r * dz;
    for (let c = 0; c <= cols; c++) {
      const x = xMin + c * dx;
      const idx = r * (cols + 1) + c;
      const inside = isInsidePolygon(x, z, poly);
      const dist = distToPolygon(x, z, poly);
      // Slight inset (0.045) keeps the gel neatly tucked inside the teal inner membrane wall
      insideMask[idx] = inside && dist >= 0.032 ? 1 : 0;
      edgeDists[idx] = Math.max(0, dist - 0.032);
    }
  }

  // Helper to assemble a clipped grid surface
  const buildClippedSurface = (isFloor: boolean) => {
    const vertIndex = new Int32Array((cols + 1) * (rows + 1)).fill(-1);
    const positions: number[] = [];
    const uvs: number[] = [];
    const aEdgeDist: number[] = [];
    const indices: number[] = [];

    const ensureVert = (c: number, r: number): number => {
      const gIdx = r * (cols + 1) + c;
      if (vertIndex[gIdx] !== -1) return vertIndex[gIdx];

      const x = xMin + c * dx;
      const z = zMin + r * dz;
      const d = edgeDists[gIdx];
      const radialNorm = Math.min(1, Math.hypot(x / 4.0, z / 1.6));

      let y: number;
      if (isFloor) {
        // Cupped deep matrix floor resting inside the cristae walls
        y = -0.82 - (1 - radialNorm * radialNorm) * 0.24;
      } else {
        // Thick glossy gel surface with realistic capillary meniscus hugging the cristae walls
        const meniscus = Math.exp(-d * 9.5) * 0.075;
        const centerPillow = Math.min(1, d * 2.4) * 0.055;
        y = 0.14 + centerPillow + meniscus;
      }

      const id = positions.length / 3;
      vertIndex[gIdx] = id;
      positions.push(x, y, z);
      uvs.push((x - xMin) / (xMax - xMin), (z - zMin) / (zMax - zMin));
      aEdgeDist.push(d);
      return id;
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i00 = r * (cols + 1) + c;
        const i10 = i00 + 1;
        const i01 = i00 + (cols + 1);
        const i11 = i01 + 1;

        const m00 = insideMask[i00];
        const m10 = insideMask[i10];
        const m01 = insideMask[i01];
        const m11 = insideMask[i11];
        const count = m00 + m10 + m01 + m11;

        if (count === 4) {
          const v00 = ensureVert(c, r);
          const v10 = ensureVert(c + 1, r);
          const v01 = ensureVert(c, r + 1);
          const v11 = ensureVert(c + 1, r + 1);
          indices.push(v00, v01, v10);
          indices.push(v10, v01, v11);
        } else if (count === 3) {
          // Smooth diagonal border fill so the gel edge hugs every cristae curve cleanly
          const verts: number[] = [];
          if (m00) verts.push(ensureVert(c, r));
          if (m01) verts.push(ensureVert(c, r + 1));
          if (m11) verts.push(ensureVert(c + 1, r + 1));
          if (m10) verts.push(ensureVert(c + 1, r));
          indices.push(verts[0], verts[1], verts[2]);
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setAttribute('aEdgeDist', new THREE.Float32BufferAttribute(aEdgeDist, 1));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  return {
    gelSurfaceGeo: buildClippedSurface(false),
    chamberFloorGeo: buildClippedSurface(true),
  };
}

/**
 * Creates a physical glossy viscous gel material extended via `onBeforeCompile` so it retains
 * full PBR studio lighting, clearcoat specular reflections, and shadows while animating heavy,
 * rolling 3D gel swells and domain-warped internal flow striations.
 */
function createViscousGelMaterial(
  options: {
    baseColor: string;
    opacity: number;
    waveAmp: number;
    cacheKey: string;
    hasEdgeAttr: boolean;
  },
) {
  const uniforms = {
    uTime: { value: 0 },
    uSelected: { value: 0 },
    uWaveAmp: { value: options.waveAmp },
  };

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(options.baseColor),
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.11,
    sheen: 0.55,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#FFF7E0'),
    reflectivity: 0.85,
    transparent: true,
    opacity: options.opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  mat.customProgramCacheKey = () => options.cacheKey;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSelected = uniforms.uSelected;
    shader.uniforms.uWaveAmp = uniforms.uWaveAmp;

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uWaveAmp;
      ${options.hasEdgeAttr ? 'attribute float aEdgeDist;' : ''}
      varying vec3 vGelWorld;
      varying float vGelEdge;
      varying float vGelCrest;

      // Multi-octave heavy viscous gel height field flowing along +X with meandering Z drift
      float gelHeight(vec2 p, float t) {
        float w1 = sin(p.x * 1.45 - t * 0.95 + sin(p.y * 1.85 + t * 0.42) * 0.9);
        float w2 = cos(p.x * 2.35 - t * 1.35 - p.y * 1.65 + sin(p.x * 0.85 - t * 0.5) * 0.7) * 0.55;
        float w3 = sin((p.x + p.y * 1.25) * 3.2 - t * 1.65) * 0.25;
        return (w1 + w2 + w3) * uWaveAmp;
      }
      ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <beginnormal_vertex>',
      `
      #include <beginnormal_vertex>
      float edgeMask = ${options.hasEdgeAttr ? 'smoothstep(0.0, 0.32, aEdgeDist)' : '1.0'};
      float eps = 0.05;
      float hC = gelHeight(position.xz, uTime) * edgeMask;
      float hX = gelHeight(position.xz + vec2(eps, 0.0), uTime) * edgeMask;
      float hZ = gelHeight(position.xz + vec2(0.0, eps), uTime) * edgeMask;
      float dHx = (hX - hC) / eps;
      float dHz = (hZ - hC) / eps;
      objectNormal = normalize(objectNormal + vec3(-dHx * 1.15, 0.0, -dHz * 1.15));
      `,
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      transformed.y += hC;
      vGelWorld = transformed;
      vGelEdge = ${options.hasEdgeAttr ? 'aEdgeDist' : '1.0'};
      vGelCrest = hC / max(uWaveAmp, 0.001);
      `,
    );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uSelected;
      varying vec3 vGelWorld;
      varying float vGelEdge;
      varying float vGelCrest;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        for (int i = 0; i < 3; i++) {
          v += a * vnoise(p);
          p = mat2(0.8, 0.6, -0.6, 0.8) * p * 1.95;
          a *= 0.5;
        }
        return v;
      }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      // Domain-warped viscous flow lines moving smoothly through the matrix
      vec2 flowCoord = vGelWorld.xz * vec2(0.85, 1.35) - vec2(uTime * 0.34, 0.0);
      float warp = fbm(flowCoord + vec2(0.0, uTime * 0.14));
      float ribbon = fbm(flowCoord * 1.55 + vec2(warp * 1.85, -warp * 1.25));
      float syrupyBand = smoothstep(0.32, 0.74, ribbon);

      // Warm translucent amber-ivory gel palette (thick protein-rich mitochondrial matrix)
      vec3 deepAmber = vec3(0.76, 0.58, 0.31);
      vec3 warmHoney = vec3(0.92, 0.79, 0.54);
      vec3 paleSheen = vec3(0.98, 0.93, 0.80);

      vec3 gelCol = mix(deepAmber, warmHoney, syrupyBand);
      // Highlight thicker crests and meniscus edges touching the cristae walls
      gelCol = mix(gelCol, paleSheen, smoothstep(0.25, 1.15, vGelCrest) * 0.42);
      float meniscusRim = exp(-vGelEdge * 8.0);
      gelCol = mix(gelCol, paleSheen, meniscusRim * 0.28);

      // Subtle selection tint when user clicks the matrix
      gelCol = mix(gelCol, vec3(0.84, 0.74, 0.52), uSelected * 0.25);
      diffuseColor.rgb = gelCol;
      // Slightly denser opacity on thick crests & meniscus walls for volumetric thickness
      diffuseColor.a = clamp(diffuseColor.a + syrupyBand * 0.11 + meniscusRim * 0.12, 0.35, 0.94);
      `,
    );
  };

  return { material: mat, uniforms };
}

/**
 * Custom animated GLSL material for internal 3D viscous gel currents snaking inside the matrix.
 */
function createGelStreamShaderMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color('#D5A75E') },
      uColorB: { value: new THREE.Color('#FAF0D7') },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        // Thick syrupy wave pulses travelling continuously along the 3D stream
        float flow1 = sin(vUv.x * 18.0 - uTime * 2.1) * 0.5 + 0.5;
        float flow2 = sin(vUv.x * 31.0 - uTime * 3.15 + vUv.y * 6.2831) * 0.5 + 0.5;
        float pulse = smoothstep(0.22, 0.88, flow1 * 0.65 + flow2 * 0.35);

        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(viewDir, normalize(vNormalView))), 2.2);

        // Smooth fade at stream endpoints so ribbons blend seamlessly into the gel volume
        float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        vec3 col = mix(uColorA, uColorB, pulse * 0.72 + fresnel * 0.45);
        float alpha = (0.28 + pulse * 0.36 + fresnel * 0.22) * endFade;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

interface MatrixGelVolumeProps {
  cristaeShape: THREE.Shape;
  isSelected: boolean;
  isPlaying: boolean;
  speed: number;
  onSelect: () => void;
  onHoverChange: (hovered: boolean) => void;
}

/**
 * Full 3D Volumetric Mitochondrial Matrix with thick, glossy, undulating viscous gel,
 * internal serpentine 3D flow streams, drifting gel droplets/enzyme clusters,
 * and bobbing circular mtDNA plasmids + mitoribosomes.
 */
export function MatrixGelVolume({
  cristaeShape,
  isSelected,
  isPlaying,
  speed,
  onSelect,
  onHoverChange,
}: MatrixGelVolumeProps) {
  const gelTimeRef = useRef(0);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);
  const ribosomesRef = useRef<THREE.InstancedMesh>(null);
  const mtDna1Ref = useRef<THREE.Group>(null);
  const mtDna2Ref = useRef<THREE.Group>(null);

  // Build exact cristae-conformed 3D gel surface and deep chamber floor
  const { gelSurfaceGeo, chamberFloorGeo } = useMemo(
    () => buildMatrixVolumeGeometries(cristaeShape),
    [cristaeShape],
  );

  // 4 serpentine 3D streamlines snaking around the cristae folds inside the translucent matrix volume
  const { streamCurves, streamGeos } = useMemo(() => {
    const curves = [
      // Main central meandering current weaving smoothly around upper & lower cristae fingers
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.35, -0.22, 0.25),
        new THREE.Vector3(-2.65, -0.14, -0.58),
        new THREE.Vector3(-1.45, -0.06, -0.18),
        new THREE.Vector3(-0.75, -0.18, -0.68),
        new THREE.Vector3(0.32, -0.08, -0.15),
        new THREE.Vector3(1.18, -0.16, -0.52),
        new THREE.Vector3(2.25, -0.1, -0.08),
        new THREE.Vector3(3.32, -0.22, -0.18),
      ]),
      // Secondary lower-depth laminar gel ribbon curling through the forward pockets
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.2, -0.45, -0.35),
        new THREE.Vector3(-2.15, -0.38, -0.78),
        new THREE.Vector3(-1.1, -0.32, -0.92),
        new THREE.Vector3(-0.08, -0.42, -0.62),
        new THREE.Vector3(0.95, -0.35, -0.96),
        new THREE.Vector3(2.15, -0.36, -0.74),
        new THREE.Vector3(3.18, -0.44, -0.32),
      ]),
      // Rear pocket swirling gel ribbon weaving around the back cristae lobes
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.1, -0.36, 0.58),
        new THREE.Vector3(-2.52, -0.26, 0.92),
        new THREE.Vector3(-1.5, -0.28, 0.88),
        new THREE.Vector3(-0.35, -0.22, 0.72),
        new THREE.Vector3(0.45, -0.28, 0.94),
        new THREE.Vector3(1.52, -0.26, 0.86),
        new THREE.Vector3(2.75, -0.34, 0.66),
      ]),
      // Deep central eddy ribbon close to the chamber bed
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.85, -0.58, 0.08),
        new THREE.Vector3(-1.6, -0.56, 0.35),
        new THREE.Vector3(-0.4, -0.58, -0.28),
        new THREE.Vector3(0.85, -0.55, 0.28),
        new THREE.Vector3(2.1, -0.57, -0.12),
        new THREE.Vector3(3.05, -0.58, 0.14),
      ]),
    ];

    const radii = [0.115, 0.092, 0.095, 0.105];
    const geos = curves.map((c, idx) => new THREE.TubeGeometry(c, 72, radii[idx], 10, false));
    return { streamCurves: curves, streamGeos: geos };
  }, []);

  // Extended PBR viscous gel surface material + animated internal stream material
  const { material: gelMaterial, uniforms: gelUniforms } = useMemo(
    () =>
      createViscousGelMaterial({
        baseColor: '#E8CC99',
        opacity: 0.74,
        waveAmp: 0.068,
        cacheKey: 'mito-matrix-viscous-gel-v1',
        hasEdgeAttr: true,
      }),
    [],
  );

  const streamMaterial = useMemo(() => createGelStreamShaderMaterial(), []);

  // 64 suspended viscous gel droplets & metabolic enzyme clusters riding the 3D streamlines
  const dropletSeeds = useMemo(() => {
    const arr: Array<{
      curveIdx: number;
      phase: number;
      rate: number;
      offsetY: number;
      offsetZ: number;
      scale: number;
      stretch: number;
    }> = [];
    for (let i = 0; i < 64; i++) {
      arr.push({
        curveIdx: i % 4,
        phase: (i * 0.173) % 1,
        rate: 0.042 + ((i * 19) % 10) * 0.0045,
        offsetY: -0.09 + ((i * 23) % 10) * 0.022,
        offsetZ: -0.16 + ((i * 29) % 10) * 0.036,
        scale: 0.042 + ((i * 7) % 8) * 0.0085,
        stretch: 1.25 + ((i * 13) % 6) * 0.14,
      });
    }
    return arr;
  }, []);

  // 44 suspended mitoribosomes & calcium-phosphate granules drifting gently inside the gel
  const ribosomeSeeds = useMemo(() => {
    const arr: Array<{
      curveIdx: number;
      phase: number;
      rate: number;
      offsetY: number;
      offsetZ: number;
      scale: number;
    }> = [];
    for (let i = 0; i < 44; i++) {
      arr.push({
        curveIdx: (i * 3) % 4,
        phase: (i * 0.219 + 0.07) % 1,
        rate: 0.024 + ((i * 11) % 7) * 0.003,
        offsetY: -0.14 + ((i * 17) % 9) * 0.026,
        offsetZ: -0.22 + ((i * 31) % 11) * 0.042,
        scale: 0.036 + ((i * 5) % 6) * 0.005,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    return () => {
      gelSurfaceGeo.dispose();
      chamberFloorGeo.dispose();
      streamGeos.forEach((g) => g.dispose());
      gelMaterial.dispose();
      streamMaterial.dispose();
    };
  }, [gelSurfaceGeo, chamberFloorGeo, streamGeos, gelMaterial, streamMaterial]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (isPlaying) {
      gelTimeRef.current += dt * speed;
    }
    const t = gelTimeRef.current;

    gelUniforms.uTime.value = t;
    gelUniforms.uSelected.value = isSelected ? 1 : 0;
    streamMaterial.uniforms.uTime.value = t;

    // Animate glossy viscous gel droplets riding the 3D matrix currents
    if (dropletsRef.current) {
      for (let i = 0; i < dropletSeeds.length; i++) {
        const s = dropletSeeds[i];
        const u = (s.phase + t * s.rate) % 1;
        const curve = streamCurves[s.curveIdx];
        curve.getPointAt(u, _pt);
        curve.getTangentAt(u, _tan);

        const bob = Math.sin(t * 1.6 + i * 0.9) * 0.035;
        _dummy.position.set(_pt.x, _pt.y + s.offsetY + bob, _pt.z + s.offsetZ);
        _dummy.lookAt(
          _dummy.position.x + _tan.x,
          _dummy.position.y + _tan.y,
          _dummy.position.z + _tan.z,
        );
        // Slightly elongated along flow direction like viscous droplets in laminar shear
        _dummy.scale.set(s.scale, s.scale * 0.85, s.scale * s.stretch);
        _dummy.updateMatrix();
        dropletsRef.current.setMatrixAt(i, _dummy.matrix);
      }
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Animate suspended mitoribosomes drifting slowly inside the gel
    if (ribosomesRef.current) {
      for (let i = 0; i < ribosomeSeeds.length; i++) {
        const s = ribosomeSeeds[i];
        const u = (s.phase + t * s.rate) % 1;
        const curve = streamCurves[s.curveIdx];
        curve.getPointAt(u, _pt);
        const bob = Math.cos(t * 1.15 + i * 1.3) * 0.03;
        _dummy.position.set(_pt.x, _pt.y + s.offsetY + bob, _pt.z + s.offsetZ);
        _dummy.rotation.set(t * 0.4 + i, t * 0.3 + i, 0);
        _dummy.scale.setScalar(s.scale);
        _dummy.updateMatrix();
        ribosomesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      ribosomesRef.current.instanceMatrix.needsUpdate = true;
    }

    // Circular mtDNA plasmids gently buoyed & rolling with the viscous matrix current
    if (mtDna1Ref.current) {
      mtDna1Ref.current.position.y = -0.18 + Math.sin(t * 1.15) * 0.045;
      mtDna1Ref.current.rotation.z = Math.sin(t * 0.7) * 0.14;
      mtDna1Ref.current.rotation.x = Math.PI / 2.2 + Math.cos(t * 0.85) * 0.08;
    }
    if (mtDna2Ref.current) {
      mtDna2Ref.current.position.y = -0.22 + Math.cos(t * 1.05 + 1.2) * 0.042;
      mtDna2Ref.current.rotation.z = 0.2 + Math.cos(t * 0.65) * 0.14;
    }
  });

  return (
    <group>
      {/* 1. Deep Organic Matrix Chamber Floor (gives rich warm 3D volume depth beneath the translucent gel) */}
      <mesh
        geometry={chamberFloorGeo}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange(true);
        }}
        onPointerOut={() => onHoverChange(false)}
      >
        <meshStandardMaterial
          color={isSelected ? '#B99259' : '#C8A36A'}
          roughness={0.78}
          metalness={0.02}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Serpentine 3D Viscous Gel Flow Ribbons weaving inside the translucent matrix cavity */}
      {streamGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={streamMaterial} renderOrder={1} />
      ))}

      {/* 3. Suspended Glossy Viscous Gel Droplets & Enzyme Complexes riding the 3D currents */}
      <instancedMesh
        ref={dropletsRef}
        args={[undefined, undefined, dropletSeeds.length]}
        frustumCulled={false}
        renderOrder={2}
      >
        <sphereGeometry args={[1, 12, 10]} />
        <meshPhysicalMaterial
          color="#F5DFB0"
          roughness={0.18}
          metalness={0.04}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
          transparent
          opacity={0.78}
        />
      </instancedMesh>

      {/* 4. Circular Mitochondrial DNA (mtDNA) Double-Ring Plasmids suspended in the Matrix Gel */}
      <group ref={mtDna1Ref} position={[-1.42, -0.18, -0.28]} rotation={[Math.PI / 2.2, 0.22, 0]}>
        <mesh>
          <torusGeometry args={[0.33, 0.032, 12, 36]} />
          <meshStandardMaterial color="#2D66A0" roughness={0.3} metalness={0.18} />
        </mesh>
        <mesh rotation={[0.14, 0.14, 0]}>
          <torusGeometry args={[0.295, 0.022, 10, 32]} />
          <meshStandardMaterial color="#5894CF" roughness={0.34} metalness={0.15} />
        </mesh>
      </group>
      <group ref={mtDna2Ref} position={[1.75, -0.22, 0.42]} rotation={[Math.PI / 2.35, -0.28, 0.2]}>
        <mesh>
          <torusGeometry args={[0.26, 0.028, 12, 30]} />
          <meshStandardMaterial color="#2D66A0" roughness={0.3} metalness={0.18} />
        </mesh>
      </group>

      {/* 5. Drifting Mitoribosomes & Matrix Granules suspended throughout the 3D gel */}
      <instancedMesh
        ref={ribosomesRef}
        args={[undefined, undefined, ribosomeSeeds.length]}
        frustumCulled={false}
        renderOrder={2}
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#6D849E" roughness={0.46} metalness={0.08} />
      </instancedMesh>

      {/* 6. Thick, Glossy, Undulating 3D Viscous Gel Top Meniscus (GPU PBR Shader) */}
      <mesh
        geometry={gelSurfaceGeo}
        material={gelMaterial}
        renderOrder={3}
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange(true);
        }}
        onPointerOut={() => onHoverChange(false)}
      />
    </group>
  );
}

interface ETCMatrixGelBedProps {
  isPlaying: boolean;
  speed: number;
}

/**
 * Matching 3D thick viscous matrix gel volume for the lower Matrix (N-side) compartment
 * of the magnified Electron Transport Chain view, providing seamless visual continuity
 * when zooming in from the 3D mitochondrion cristae.
 */
export function ETCMatrixGelBed({ isPlaying, speed }: ETCMatrixGelBedProps) {
  const timeRef = useRef(0);
  const dropletsRef = useRef<THREE.InstancedMesh>(null);

  const { material: bedGelMat, uniforms: bedUniforms } = useMemo(
    () =>
      createViscousGelMaterial({
        baseColor: '#EBD4A7',
        opacity: 0.42,
        waveAmp: 0.11,
        cacheKey: 'etc-matrix-viscous-gel-v1',
        hasEdgeAttr: false,
      }),
    [],
  );

  const streamMat = useMemo(() => createGelStreamShaderMaterial(), []);

  const { curves, streamGeos } = useMemo(() => {
    const cList = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-10.8, -2.9, -1.2),
        new THREE.Vector3(-5.2, -2.65, -0.4),
        new THREE.Vector3(0.4, -2.95, -1.35),
        new THREE.Vector3(6.0, -2.68, -0.5),
        new THREE.Vector3(11.4, -2.9, -1.1),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-10.6, -2.55, 0.9),
        new THREE.Vector3(-4.6, -2.85, 1.35),
        new THREE.Vector3(1.5, -2.55, 0.8),
        new THREE.Vector3(7.2, -2.82, 1.3),
        new THREE.Vector3(11.3, -2.58, 0.85),
      ]),
    ];
    return {
      curves: cList,
      streamGeos: cList.map((c) => new THREE.TubeGeometry(c, 64, 0.14, 8, false)),
    };
  }, []);

  const droplets = useMemo(() => {
    const arr: Array<{
      curveIdx: number;
      phase: number;
      rate: number;
      yOff: number;
      zOff: number;
      scale: number;
    }> = [];
    for (let i = 0; i < 36; i++) {
      arr.push({
        curveIdx: i % 2,
        phase: (i * 0.19) % 1,
        rate: 0.032 + (i % 6) * 0.004,
        yOff: -0.22 + (i % 5) * 0.11,
        zOff: -0.55 + ((i * 17) % 10) * 0.12,
        scale: 0.075 + (i % 5) * 0.018,
      });
    }
    return arr;
  }, []);

  const bedPlaneGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(23.4, 5.4, 72, 20);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      bedPlaneGeo.dispose();
      bedGelMat.dispose();
      streamMat.dispose();
      streamGeos.forEach((g) => g.dispose());
    };
  }, [bedPlaneGeo, bedGelMat, streamMat, streamGeos]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (isPlaying) {
      timeRef.current += dt * speed;
    }
    const t = timeRef.current;
    bedUniforms.uTime.value = t;
    streamMat.uniforms.uTime.value = t;

    if (dropletsRef.current) {
      for (let i = 0; i < droplets.length; i++) {
        const d = droplets[i];
        const u = (d.phase + t * d.rate) % 1;
        const curve = curves[d.curveIdx];
        curve.getPointAt(u, _pt);
        curve.getTangentAt(u, _tan);
        _dummy.position.set(
          _pt.x,
          _pt.y + d.yOff + Math.sin(t * 1.2 + i) * 0.05,
          _pt.z + d.zOff,
        );
        _dummy.lookAt(
          _dummy.position.x + _tan.x,
          _dummy.position.y + _tan.y,
          _dummy.position.z + _tan.z,
        );
        _dummy.scale.set(d.scale, d.scale * 0.85, d.scale * 1.45);
        _dummy.updateMatrix();
        dropletsRef.current.setMatrixAt(i, _dummy.matrix);
      }
      dropletsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Translucent 3D undulating viscous gel layer along the lower Matrix bed */}
      <mesh
        geometry={bedPlaneGeo}
        position={[0.5, -3.28, 0]}
        material={bedGelMat}
        renderOrder={1}
      />

      {/* Soft warm lower volume cushion beneath the gel surface */}
      <mesh position={[0.5, -3.55, 0]} renderOrder={0}>
        <boxGeometry args={[23.2, 0.45, 5.2]} />
        <meshStandardMaterial
          color="#DFC493"
          roughness={0.65}
          transparent
          opacity={0.22}
          depthWrite={false}
        />
      </mesh>

      {/* Gentle 3D flowing viscous gel currents in the Matrix compartment */}
      {streamGeos.map((geo, idx) => (
        <mesh key={idx} geometry={geo} material={streamMat} renderOrder={1} />
      ))}

      {/* Suspended viscous gel droplets drifting smoothly through the Matrix */}
      <instancedMesh
        ref={dropletsRef}
        args={[undefined, undefined, droplets.length]}
        frustumCulled={false}
        renderOrder={1}
      >
        <sphereGeometry args={[1, 10, 8]} />
        <meshPhysicalMaterial
          color="#F3D9A4"
          roughness={0.22}
          clearcoat={0.85}
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </instancedMesh>
    </group>
  );
}
