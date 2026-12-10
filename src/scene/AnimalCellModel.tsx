import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './LabelSystem';
import { createBiologicalMembraneMaps, createSoftShadowTexture } from './biologicalTextures';
import { HERO_MITO_IN_CELL_POS } from '../data/biochemistry';
import type { CellIntroPhase, EntityId } from '../types/simulation';

interface AnimalCellModelProps {
  selectedEntityId: EntityId | null;
  onSelectEntity: (id: EntityId) => void;
  onZoomToMitochondrion: () => void;
  showLabels: boolean;
  isPlaying: boolean;
  speed: number;
  introPhase: CellIntroPhase;
}

const _dummy = new THREE.Object3D();

function createArcSheetGeometry(
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number,
  height: number,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, startAngle, endAngle, false);
  shape.absarc(0, 0, innerR, endAngle, startAngle, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 28,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, height * 0.5, 0);
  return geo;
}

/**
 * Curved serpentine cristae ribbon for realistic miniature mitochondria inside the cell.
 */
function createMiniCristaeGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.56, 0);
  s.bezierCurveTo(-0.56, 0.24, -0.38, 0.28, -0.3, 0.28);
  s.lineTo(-0.24, 0.04);
  s.lineTo(-0.14, 0.04);
  s.lineTo(-0.08, 0.28);
  s.lineTo(0.08, 0.28);
  s.lineTo(0.14, 0.04);
  s.lineTo(0.24, 0.04);
  s.lineTo(0.3, 0.26);
  s.bezierCurveTo(0.44, 0.25, 0.56, 0.16, 0.56, 0);
  s.bezierCurveTo(0.56, -0.16, 0.44, -0.26, 0.28, -0.26);
  s.lineTo(0.2, -0.05);
  s.lineTo(0.1, -0.05);
  s.lineTo(0.02, -0.28);
  s.lineTo(-0.16, -0.28);
  s.lineTo(-0.24, -0.05);
  s.lineTo(-0.34, -0.05);
  s.bezierCurveTo(-0.46, -0.22, -0.56, -0.16, -0.56, 0);

  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
    curveSegments: 16,
  });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.14, 0);
  return g;
}

export function AnimalCellModel({
  selectedEntityId,
  onSelectEntity,
  onZoomToMitochondrion,
  showLabels,
  isPlaying,
  speed,
  introPhase,
}: AnimalCellModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const heroRingRef = useRef<THREE.Mesh>(null);
  const freeRibosomesRef = useRef<THREE.InstancedMesh>(null);
  const roughERRibosomesRef = useRef<THREE.InstancedMesh>(null);
  const poresRef = useRef<THREE.InstancedMesh>(null);
  const [hovered, setHovered] = useState<EntityId | null>(null);

  useEffect(() => {
    document.body.dataset.hover3d = hovered ? 'true' : 'false';
    return () => {
      document.body.dataset.hover3d = 'false';
    };
  }, [hovered]);

  // Realistic procedural PBR biological membrane maps
  const textures = useMemo(() => {
    const plasmaMaps = createBiologicalMembraneMaps({
      baseColor: '#8FB2D4',
      secondaryColor: '#B8D4EE',
      accentColor: '#6A8EB3',
      seed: 11,
      repeatX: 4,
      repeatY: 3,
      cellCount: 380,
    });
    const nucleusMaps = createBiologicalMembraneMaps({
      baseColor: '#4B6F9C',
      secondaryColor: '#6990BE',
      accentColor: '#314F75',
      seed: 23,
      repeatX: 3,
      repeatY: 2,
      cellCount: 280,
    });
    const erMaps = createBiologicalMembraneMaps({
      baseColor: '#4E8FA2',
      secondaryColor: '#76B3C4',
      accentColor: '#366D7E',
      seed: 37,
      repeatX: 4,
      repeatY: 2,
      cellCount: 300,
    });
    const mitoOuterMaps = createBiologicalMembraneMaps({
      baseColor: '#3C78B0',
      secondaryColor: '#6199CE',
      accentColor: '#255582',
      seed: 51,
      repeatX: 3,
      repeatY: 2,
      cellCount: 240,
    });
    const shadowTex = createSoftShadowTexture();

    return { plasmaMaps, nucleusMaps, erMaps, mitoOuterMaps, shadowTex };
  }, []);

  useEffect(() => {
    return () => {
      textures.plasmaMaps.dispose();
      textures.nucleusMaps.dispose();
      textures.erMaps.dispose();
      textures.mitoOuterMaps.dispose();
      textures.shadowTex.dispose();
    };
  }, [textures]);

  const geometries = useMemo(() => {
    const cellLower = new THREE.SphereGeometry(
      5.7,
      64,
      40,
      0,
      Math.PI * 2,
      Math.PI * 0.45,
      Math.PI * 0.55,
    );
    cellLower.scale(1.07, 0.72, 0.95);

    const cellCanopy = new THREE.SphereGeometry(
      5.7,
      56,
      30,
      Math.PI * 0.94,
      Math.PI * 1.12,
      0,
      Math.PI * 0.48,
    );
    cellCanopy.scale(1.07, 0.72, 0.95);

    const cytoplasmBed = new THREE.SphereGeometry(
      5.4,
      52,
      30,
      0,
      Math.PI * 2,
      Math.PI * 0.48,
      Math.PI * 0.52,
    );
    cytoplasmBed.scale(1.06, 0.68, 0.94);

    // Rough ER lamellar sheets wrapping the nucleus
    const er1 = createArcSheetGeometry(2.02, 2.28, Math.PI * 0.48, Math.PI * 1.46, 0.95);
    const er2 = createArcSheetGeometry(2.5, 2.75, Math.PI * 0.58, Math.PI * 1.38, 0.86);
    const er3 = createArcSheetGeometry(2.96, 3.2, Math.PI * 0.72, Math.PI * 1.28, 0.74);

    // Smooth ER interconnected tubular network extending outward
    const smoothCurves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.3, 0.12, 1.0),
        new THREE.Vector3(-3.75, 0.25, 1.45),
        new THREE.Vector3(-3.5, 0.14, 2.15),
        new THREE.Vector3(-2.95, 0.22, 2.35),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.7, 0.2, 1.4),
        new THREE.Vector3(-4.25, 0.08, 1.85),
        new THREE.Vector3(-3.95, 0.24, 2.55),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.45, 0.15, 2.05),
        new THREE.Vector3(-3.2, 0.34, 1.6),
        new THREE.Vector3(-2.75, 0.12, 1.85),
      ]),
    ];
    const smoothTubes = smoothCurves.map((c) => new THREE.TubeGeometry(c, 24, 0.14, 12, false));

    // Golgi Apparatus stacked fenestrated crescents
    const golgi1 = createArcSheetGeometry(1.05, 1.26, -Math.PI * 0.34, Math.PI * 0.34, 0.56);
    const golgi2 = createArcSheetGeometry(1.42, 1.62, -Math.PI * 0.3, Math.PI * 0.3, 0.52);
    const golgi3 = createArcSheetGeometry(1.78, 1.98, -Math.PI * 0.26, Math.PI * 0.26, 0.46);
    const golgi4 = createArcSheetGeometry(2.12, 2.3, -Math.PI * 0.22, Math.PI * 0.22, 0.4);

    // Cytoskeleton microtubule tracks radiating from Centrosome [1.35, 0.22, -0.5]
    const cytoCurves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, 0.18, -0.5),
        new THREE.Vector3(1.9, 0.12, 0.45),
        new THREE.Vector3(2.45, 0.16, 1.5),
        new THREE.Vector3(3.7, 0.06, 2.75),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, 0.18, -0.5),
        new THREE.Vector3(0.45, 0.1, 1.2),
        new THREE.Vector3(-0.6, 0.05, 2.8),
        new THREE.Vector3(-1.4, -0.05, 4.1),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, 0.18, -0.5),
        new THREE.Vector3(2.9, 0.14, -0.9),
        new THREE.Vector3(4.5, 0.04, -1.2),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, 0.18, -0.5),
        new THREE.Vector3(0.95, 0.1, -1.9),
        new THREE.Vector3(0.55, 0.06, -3.7),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, 0.18, -0.5),
        new THREE.Vector3(2.6, 0.08, 0.25),
        new THREE.Vector3(4.65, 0.02, 0.7),
      ]),
    ];
    const cytoTubes = cytoCurves.map((c) => new THREE.TubeGeometry(c, 28, 0.032, 8, false));

    // Chromatin fiber strands inside cutaway nucleus
    const chromatinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.7, 0.12, -0.45),
      new THREE.Vector3(-0.25, 0.32, 0.48),
      new THREE.Vector3(0.52, 0.14, 0.28),
      new THREE.Vector3(0.42, 0.28, -0.52),
      new THREE.Vector3(-0.35, 0.18, -0.68),
    ]);
    const chromatinTube = new THREE.TubeGeometry(chromatinCurve, 36, 0.048, 8, true);

    const miniCristae = createMiniCristaeGeometry();

    return {
      cellLower,
      cellCanopy,
      cytoplasmBed,
      er1,
      er2,
      er3,
      smoothTubes,
      golgi1,
      golgi2,
      golgi3,
      golgi4,
      cytoTubes,
      chromatinTube,
      miniCristae,
    };
  }, []);

  useEffect(() => {
    return () => {
      geometries.cellLower.dispose();
      geometries.cellCanopy.dispose();
      geometries.cytoplasmBed.dispose();
      geometries.er1.dispose();
      geometries.er2.dispose();
      geometries.er3.dispose();
      geometries.smoothTubes.forEach((g) => g.dispose());
      geometries.golgi1.dispose();
      geometries.golgi2.dispose();
      geometries.golgi3.dispose();
      geometries.golgi4.dispose();
      geometries.cytoTubes.forEach((g) => g.dispose());
      geometries.chromatinTube.dispose();
      geometries.miniCristae.dispose();
    };
  }, [geometries]);

  // Free cytosolic polyribosomes (clustered naturally across cytoplasm)
  const freeRibosomeCoords = useMemo(() => {
    const arr: Array<[number, number, number, number]> = [];
    for (let i = 0; i < 62; i++) {
      const a = i * 2.39996;
      const r = 1.65 + ((i * 23) % 100) / 30;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r * 0.86;
      const distHero = Math.hypot(x - HERO_MITO_IN_CELL_POS[0], z - HERO_MITO_IN_CELL_POS[2]);
      const distNuc = Math.hypot(x + 1.45, z + 0.55);
      if (distHero > 1.35 && distNuc > 2.0 && Math.hypot(x, z) < 4.85) {
        arr.push([x, -0.12 + ((i * 13) % 10) * 0.055, z, 0.052 + (i % 3) * 0.014]);
      }
    }
    return arr;
  }, []);

  // Ribosomes studding the Rough ER cisternae
  const roughERRibosomeCoords = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    const rings = [
      { r: 2.31, a0: Math.PI * 0.52, a1: Math.PI * 1.42, count: 32 },
      { r: 2.78, a0: Math.PI * 0.62, a1: Math.PI * 1.34, count: 30 },
      { r: 3.22, a0: Math.PI * 0.75, a1: Math.PI * 1.25, count: 22 },
    ];
    for (const ring of rings) {
      for (let i = 0; i < ring.count; i++) {
        const u = i / (ring.count - 1);
        const angle = THREE.MathUtils.lerp(ring.a0, ring.a1, u);
        const x = -1.45 + Math.cos(angle) * ring.r;
        const z = -0.55 + Math.sin(angle) * ring.r;
        const y = 0.06 + (i % 3) * 0.22;
        arr.push([x, y, z]);
      }
    }
    return arr;
  }, []);

  // Nuclear pores
  const nuclearPoreCoords = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < 30; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 30);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.62;
      const x = Math.sin(phi) * Math.cos(theta) * r;
      const y = Math.cos(phi) * r;
      const z = Math.sin(phi) * Math.sin(theta) * r;
      if (y > -0.65 && y < 1.15) arr.push([x, y, z]);
    }
    return arr;
  }, []);

  useEffect(() => {
    if (freeRibosomesRef.current) {
      freeRibosomeCoords.forEach(([x, y, z, s], i) => {
        _dummy.position.set(x, y, z);
        _dummy.scale.setScalar(s);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        freeRibosomesRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      freeRibosomesRef.current.instanceMatrix.needsUpdate = true;
      freeRibosomesRef.current.computeBoundingSphere();
    }
    if (roughERRibosomesRef.current) {
      roughERRibosomeCoords.forEach(([x, y, z], i) => {
        _dummy.position.set(x, y, z);
        _dummy.scale.setScalar(0.056);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        roughERRibosomesRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      roughERRibosomesRef.current.instanceMatrix.needsUpdate = true;
      roughERRibosomesRef.current.computeBoundingSphere();
    }
    if (poresRef.current) {
      nuclearPoreCoords.forEach(([x, y, z], i) => {
        _dummy.position.set(x, y, z);
        _dummy.lookAt(x * 2, y * 2, z * 2);
        _dummy.scale.setScalar(0.085);
        _dummy.updateMatrix();
        poresRef.current!.setMatrixAt(i, _dummy.matrix);
      });
      poresRef.current.instanceMatrix.needsUpdate = true;
      poresRef.current.computeBoundingSphere();
    }
  }, [freeRibosomeCoords, roughERRibosomeCoords, nuclearPoreCoords]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    if (rootRef.current) {
      if (introPhase === 'showing-cell') {
        rootRef.current.rotation.y = Math.sin(t * 0.5) * 0.12;
      } else if (introPhase === 'zooming-to-mito') {
        rootRef.current.rotation.y = THREE.MathUtils.damp(rootRef.current.rotation.y, 0, 7, dt);
      } else if (isPlaying) {
        rootRef.current.position.y = Math.sin(t * 0.65 * speed) * 0.045;
      }
    }

    if (heroRingRef.current) {
      heroRingRef.current.rotation.z = t * 0.9;
      const pulse = 1 + Math.sin(t * 3.0) * 0.05;
      heroRingRef.current.scale.set(pulse, pulse, 1);
    }
  });

  const interactive = introPhase === 'idle';
  const isSelected = (id: EntityId) => selectedEntityId === id || hovered === id;

  const makeHoverHandlers = (id: EntityId) => ({
    onClick: (e: { stopPropagation: () => void }) => {
      if (!interactive) return;
      e.stopPropagation();
      onSelectEntity(id);
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      if (!interactive) return;
      e.stopPropagation();
      setHovered(id);
    },
    onPointerOut: () => setHovered(null),
  });

  const secondaryMitochondria: Array<{
    pos: [number, number, number];
    rot: [number, number, number];
    scale: number;
  }> = [
    { pos: [-1.75, 0.2, 2.9], rot: [0.06, 0.72, 0.04], scale: 0.72 },
    { pos: [3.65, 0.16, -0.85], rot: [-0.06, -0.85, 0.04], scale: 0.7 },
    { pos: [-3.55, 0.12, -2.15], rot: [0.05, 1.18, -0.05], scale: 0.62 },
    { pos: [0.85, 0.16, 3.65], rot: [0.04, 0.22, -0.05], scale: 0.64 },
  ];

  // Helper angles for 9-triplet Centriole barrel
  const centrioleTriplets = useMemo(
    () => Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2),
    [],
  );

  return (
    <group ref={rootRef} position={[0, 0, 0]}>
      {/* Realistic soft radial contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.22, 0]}>
        <planeGeometry args={[15.5, 14.5]} />
        <meshBasicMaterial map={textures.shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* 1. Plasma Membrane — Realistic Bump-Mapped Bilayer Shell */}
      <mesh geometry={geometries.cellLower} castShadow receiveShadow {...makeHoverHandlers('plasma_membrane')}>
        <meshPhysicalMaterial
          map={textures.plasmaMaps.map}
          bumpMap={textures.plasmaMaps.bumpMap}
          bumpScale={0.07}
          roughnessMap={textures.plasmaMaps.roughnessMap}
          color={isSelected('plasma_membrane') ? '#6E9FCF' : '#A6C2DF'}
          roughness={0.34}
          metalness={0.04}
          clearcoat={0.35}
          clearcoatRoughness={0.28}
          sheen={0.35}
          sheenColor="#D8ECFF"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Membrane Cross-Section Bilayer Lip */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.63, 0]} scale={[6.05, 5.36, 1]}>
        <torusGeometry args={[1, 0.036, 14, 88]} />
        <meshStandardMaterial color="#7BA2CA" roughness={0.38} metalness={0.06} />
      </mesh>

      {/* Translucent Rear Glycocalyx Canopy */}
      <mesh geometry={geometries.cellCanopy} renderOrder={4}>
        <meshPhysicalMaterial
          color="#BFD6EC"
          roughness={0.2}
          transparent
          opacity={0.19}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Cytoplasm Interior Bed */}
      <mesh geometry={geometries.cytoplasmBed} {...makeHoverHandlers('cytoplasm')}>
        <meshStandardMaterial
          color={isSelected('cytoplasm') ? '#DFEAF5' : '#ECF2F8'}
          roughness={0.72}
          side={THREE.BackSide}
        />
      </mesh>

      {/* 3. Cytoskeleton Microtubule Tracks */}
      <group {...makeHoverHandlers('cytoskeleton')}>
        {geometries.cytoTubes.map((geo, idx) => (
          <mesh key={idx} geometry={geo}>
            <meshStandardMaterial
              color={isSelected('cytoskeleton') ? '#2878C8' : '#8AA7C4'}
              roughness={0.42}
              metalness={0.12}
            />
          </mesh>
        ))}
      </group>

      {/* 4. Free Cytosolic Ribosomes */}
      <instancedMesh
        ref={freeRibosomesRef}
        args={[undefined, undefined, freeRibosomeCoords.length]}
        {...makeHoverHandlers('ribosomes')}
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color={isSelected('ribosomes') ? '#2878C8' : '#7189A6'}
          roughness={0.45}
          metalness={0.08}
        />
      </instancedMesh>

      {/* 5. Nucleus + Chromatin + Nuclear Pores + 6. Nucleolus */}
      <group position={[-1.45, 0.38, -0.55]}>
        <mesh castShadow receiveShadow {...makeHoverHandlers('nucleus')}>
          <sphereGeometry args={[1.6, 44, 32, 0, Math.PI * 2, Math.PI * 0.25, Math.PI * 0.75]} />
          <meshPhysicalMaterial
            map={textures.nucleusMaps.map}
            bumpMap={textures.nucleusMaps.bumpMap}
            bumpScale={0.08}
            roughnessMap={textures.nucleusMaps.roughnessMap}
            color={isSelected('nucleus') ? '#396396' : '#5278A8'}
            roughness={0.36}
            metalness={0.06}
            clearcoat={0.28}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Inner Nucleoplasm */}
        <mesh {...makeHoverHandlers('nucleus')}>
          <sphereGeometry args={[1.45, 32, 24, 0, Math.PI * 2, Math.PI * 0.3, Math.PI * 0.7]} />
          <meshStandardMaterial color="#83A3CA" roughness={0.62} side={THREE.DoubleSide} />
        </mesh>
        {/* Chromatin fiber loops */}
        <mesh geometry={geometries.chromatinTube} {...makeHoverHandlers('nucleus')}>
          <meshStandardMaterial color="#466894" roughness={0.5} />
        </mesh>
        {/* Nuclear Pore Complexes */}
        <instancedMesh ref={poresRef} args={[undefined, undefined, nuclearPoreCoords.length]}>
          <torusGeometry args={[1, 0.34, 8, 14]} />
          <meshStandardMaterial color="#9BBBE0" roughness={0.36} />
        </instancedMesh>

        {/* Distinct Clickable Nucleolus */}
        <mesh position={[0.16, 0.22, 0.12]} castShadow {...makeHoverHandlers('nucleolus')}>
          <sphereGeometry args={[0.56, 28, 28]} />
          <meshPhysicalMaterial
            bumpMap={textures.nucleusMaps.bumpMap}
            bumpScale={0.05}
            color={isSelected('nucleolus') ? '#1A3454' : '#28456A'}
            roughness={0.38}
            metalness={0.12}
            clearcoat={0.22}
          />
        </mesh>
      </group>

      {/* 7. Rough Endoplasmic Reticulum (Studded with Ribosomes) */}
      <group position={[-1.45, 0.16, -0.55]} {...makeHoverHandlers('rough_er')}>
        <mesh geometry={geometries.er1} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={textures.erMaps.map}
            bumpMap={textures.erMaps.bumpMap}
            bumpScale={0.06}
            color={isSelected('rough_er') ? '#268594' : '#4E8FA2'}
            roughness={0.4}
            clearcoat={0.2}
          />
        </mesh>
        <mesh geometry={geometries.er2} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={textures.erMaps.map}
            bumpMap={textures.erMaps.bumpMap}
            bumpScale={0.06}
            color={isSelected('rough_er') ? '#217887' : '#5E9EB0'}
            roughness={0.42}
            clearcoat={0.18}
          />
        </mesh>
        <mesh geometry={geometries.er3} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={textures.erMaps.map}
            bumpMap={textures.erMaps.bumpMap}
            bumpScale={0.06}
            color={isSelected('rough_er') ? '#1B6B78' : '#70AEBF'}
            roughness={0.44}
          />
        </mesh>
      </group>
      {/* Rough ER Membrane-Bound Ribosomes */}
      <instancedMesh
        ref={roughERRibosomesRef}
        args={[undefined, undefined, roughERRibosomeCoords.length]}
        {...makeHoverHandlers('rough_er')}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial color="#365A78" roughness={0.45} />
      </instancedMesh>

      {/* 8. Smooth Endoplasmic Reticulum (Branching Tubular Network) */}
      <group {...makeHoverHandlers('smooth_er')}>
        {geometries.smoothTubes.map((geo, idx) => (
          <mesh key={idx} geometry={geo} castShadow>
            <meshPhysicalMaterial
              bumpMap={textures.erMaps.bumpMap}
              bumpScale={0.04}
              color={isSelected('smooth_er') ? '#2C9B97' : '#65ABA9'}
              roughness={0.36}
              clearcoat={0.24}
            />
          </mesh>
        ))}
      </group>

      {/* 9. Golgi Apparatus (Stacked Cisternae + Budding Secretory Vesicles) */}
      <group position={[0.45, 0.18, -2.55]} rotation={[0, -Math.PI * 0.48, 0]} {...makeHoverHandlers('golgi_apparatus')}>
        {[geometries.golgi1, geometries.golgi2, geometries.golgi3, geometries.golgi4].map(
          (geo, idx) => (
            <mesh key={idx} geometry={geo} castShadow>
              <meshPhysicalMaterial
                bumpMap={textures.erMaps.bumpMap}
                bumpScale={0.045}
                color={
                  isSelected('golgi_apparatus')
                    ? '#BF6F49'
                    : ['#C98664', '#D49675', '#DFA789', '#E6B79E'][idx]
                }
                roughness={0.38}
                clearcoat={0.22}
              />
            </mesh>
          ),
        )}
        {[
          [2.48, 0.18, -0.42, 0.15],
          [2.6, 0.1, 0.25, 0.13],
          [2.38, 0.24, 0.74, 0.14],
          [2.72, 0.16, -0.05, 0.11],
        ].map(([vx, vy, vz, vr], idx) => (
          <mesh key={idx} position={[vx, vy, vz]}>
            <sphereGeometry args={[vr, 14, 14]} />
            <meshPhysicalMaterial color="#D69472" roughness={0.34} clearcoat={0.25} />
          </mesh>
        ))}
      </group>

      {/* 10. Lysosomes (Acidic Digestive Vesicles with internal enzymatic granules) */}
      <group {...makeHoverHandlers('lysosome')}>
        {[
          [2.72, 0.28, -2.25, 0.44],
          [3.55, 0.2, -2.65, 0.32],
          [2.15, 0.2, -3.15, 0.28],
        ].map(([lx, ly, lz, lr], idx) => (
          <group key={idx} position={[lx, ly, lz]}>
            <mesh castShadow>
              <sphereGeometry args={[lr, 24, 24]} />
              <meshPhysicalMaterial
                bumpMap={textures.plasmaMaps.bumpMap}
                bumpScale={0.035}
                color={isSelected('lysosome') ? '#9E5468' : '#AD687A'}
                roughness={0.3}
                clearcoat={0.35}
              />
            </mesh>
            {/* Subtle surface enzymatic dimple accents */}
            <mesh position={[lr * 0.45, lr * 0.55, lr * 0.2]}>
              <sphereGeometry args={[lr * 0.18, 10, 10]} />
              <meshStandardMaterial color="#8A475A" roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 11. Peroxisomes (Oxidative Microbodies with Crystalline Core) */}
      <group {...makeHoverHandlers('peroxisome')}>
        {[
          [-0.65, 0.24, 3.45, 0.36],
          [-1.35, 0.2, 3.85, 0.27],
        ].map(([px, py, pz, pr], idx) => (
          <group key={idx} position={[px, py, pz]}>
            <mesh castShadow>
              <sphereGeometry args={[pr, 22, 22]} />
              <meshPhysicalMaterial
                color={isSelected('peroxisome') ? '#498A7A' : '#65A394'}
                roughness={0.28}
                clearcoat={0.3}
                transparent
                opacity={0.86}
              />
            </mesh>
            {/* Internal crystalline urate-oxidase core */}
            <mesh rotation={[0.4, 0.6, 0.2]}>
              <boxGeometry args={[pr * 0.72, pr * 0.72, pr * 0.72]} />
              <meshStandardMaterial color="#2D6155" roughness={0.35} metalness={0.18} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 12. Centrosome (Orthogonal Pair of 9-Triplet Microtubule Centrioles) */}
      <group position={[1.35, 0.34, -0.5]} {...makeHoverHandlers('centrosome')}>
        {/* Mother Centriole (vertical) */}
        <group rotation={[0.15, 0, 0.1]}>
          {centrioleTriplets.map((ang, i) => (
            <mesh key={i} position={[Math.cos(ang) * 0.17, 0, Math.sin(ang) * 0.17]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.62, 8]} />
              <meshStandardMaterial
                color={isSelected('centrosome') ? '#C88424' : '#D49E48'}
                roughness={0.32}
                metalness={0.22}
              />
            </mesh>
          ))}
        </group>
        {/* Daughter Centriole (perpendicular) */}
        <group position={[0.42, -0.05, 0.18]} rotation={[0.2, 0.35, Math.PI / 2]}>
          {centrioleTriplets.map((ang, i) => (
            <mesh key={i} position={[Math.cos(ang) * 0.16, 0, Math.sin(ang) * 0.16]} castShadow>
              <cylinderGeometry args={[0.034, 0.034, 0.56, 8]} />
              <meshStandardMaterial
                color={isSelected('centrosome') ? '#B8741C' : '#C8913D'}
                roughness={0.34}
                metalness={0.22}
              />
            </mesh>
          ))}
        </group>
      </group>

      {/* 13a. Secondary Realistic Cutaway Mitochondria in Cytoplasm */}
      {secondaryMitochondria.map((m, idx) => (
        <group
          key={idx}
          position={m.pos}
          rotation={m.rot}
          scale={m.scale}
          onClick={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onSelectEntity('cell_mitochondrion');
          }}
          onDoubleClick={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            onZoomToMitochondrion();
          }}
          onPointerOver={(e) => {
            if (!interactive) return;
            e.stopPropagation();
            setHovered('cell_mitochondrion');
          }}
          onPointerOut={() => setHovered(null)}
        >
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <capsuleGeometry args={[0.44, 0.96, 12, 22]} />
            <meshPhysicalMaterial
              map={textures.mitoOuterMaps.map}
              bumpMap={textures.mitoOuterMaps.bumpMap}
              bumpScale={0.04}
              color="#437EB3"
              roughness={0.34}
              clearcoat={0.26}
            />
          </mesh>
          <mesh geometry={geometries.miniCristae} position={[0, 0.25, 0]} scale={[1.25, 1, 1.1]}>
            <meshStandardMaterial color="#20A69A" roughness={0.38} />
          </mesh>
        </group>
      ))}

      {/* 13b. HERO TARGET MITOCHONDRION (Realistic Cutaway + Serpentine Cristae) */}
      <group
        position={HERO_MITO_IN_CELL_POS}
        rotation={[0.06, -0.42, 0.04]}
        onClick={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          onSelectEntity('cell_mitochondrion');
        }}
        onDoubleClick={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          onZoomToMitochondrion();
        }}
        onPointerOver={(e) => {
          if (!interactive) return;
          e.stopPropagation();
          setHovered('cell_mitochondrion');
        }}
        onPointerOut={() => setHovered(null)}
      >
        {/* Cutaway Outer Mitochondrial Shell */}
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <capsuleGeometry args={[0.58, 1.28, 16, 28]} />
          <meshPhysicalMaterial
            map={textures.mitoOuterMaps.map}
            bumpMap={textures.mitoOuterMaps.bumpMap}
            bumpScale={0.05}
            color={isSelected('cell_mitochondrion') ? '#2878C8' : '#3C78B2'}
            roughness={0.3}
            metalness={0.08}
            clearcoat={0.32}
          />
        </mesh>
        {/* Realistic Serpentine Inner Cristae Folds */}
        <mesh geometry={geometries.miniCristae} position={[0, 0.34, 0]} scale={[1.65, 1.15, 1.45]} castShadow>
          <meshPhysicalMaterial
            bumpMap={textures.erMaps.bumpMap}
            bumpScale={0.03}
            color="#20A69A"
            roughness={0.34}
            clearcoat={0.22}
          />
        </mesh>

        {/* Rotating Target Focus Ring */}
        <mesh ref={heroRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.72, 0]}>
          <ringGeometry args={[1.08, 1.2, 48]} />
          <meshBasicMaterial color="#2878C8" side={THREE.DoubleSide} transparent opacity={0.85} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.7, 0]}>
          <ringGeometry args={[0.9, 0.96, 48]} />
          <meshBasicMaterial color="#20A69A" side={THREE.DoubleSide} transparent opacity={0.68} />
        </mesh>
      </group>

      {/* ============================================================
          COMPLETE NAMED LABELS FOR EVERY ORGANELLE IN THE ANIMAL CELL
      ============================================================ */}
      {showLabels && introPhase !== 'zooming-to-mito' && (
        <>
          {(
            [
              { id: 'plasma_membrane', label: 'Plasma Membrane', pos: [-5.15, 1.35, 1.45] },
              { id: 'cytoplasm', label: 'Cytoplasm', pos: [4.55, 0.85, 2.35] },
              { id: 'nucleus', label: 'Nucleus', pos: [-1.75, 2.45, -0.95] },
              { id: 'nucleolus', label: 'Nucleolus', pos: [-0.95, 1.55, 0.25] },
              { id: 'rough_er', label: 'Rough ER', pos: [-4.45, 1.35, -0.95] },
              { id: 'smooth_er', label: 'Smooth ER', pos: [-4.15, 1.1, 2.25] },
              { id: 'golgi_apparatus', label: 'Golgi Apparatus', pos: [0.85, 1.45, -3.75] },
              { id: 'lysosome', label: 'Lysosome', pos: [3.2, 1.25, -2.55] },
              { id: 'peroxisome', label: 'Peroxisome', pos: [-0.85, 1.1, 3.85] },
              { id: 'centrosome', label: 'Centrosome', pos: [1.55, 1.35, -0.55] },
              { id: 'ribosomes', label: 'Ribosomes', pos: [-2.45, 0.88, 3.75] },
              { id: 'cytoskeleton', label: 'Cytoskeleton', pos: [3.8, 0.88, 0.45] },
            ] as Array<{ id: EntityId; label: string; pos: [number, number, number] }>
          ).map((item) => (
            <SceneLabel key={item.id} position={item.pos} center>
              <button
                type="button"
                disabled={!interactive}
                onClick={() => onSelectEntity(item.id)}
                className={`pointer-events-auto px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap border rounded-md transition-colors ${
                  selectedEntityId === item.id
                    ? 'bg-[#14263D] text-white border-[#14263D]'
                    : 'bg-white/95 text-[#14263D] border-[#CBD5E1] hover:border-[#2878C8] hover:text-[#2878C8]'
                }`}
              >
                {item.label}
              </button>
            </SceneLabel>
          ))}

          {/* Highlighted Target Mitochondrion Callout */}
          <SceneLabel
            position={[
              HERO_MITO_IN_CELL_POS[0],
              HERO_MITO_IN_CELL_POS[1] + 1.52,
              HERO_MITO_IN_CELL_POS[2],
            ]}
            center
          >
            {interactive ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelectEntity('cell_mitochondrion')}
                  className={`pointer-events-auto px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap border rounded-md transition-colors ${
                    selectedEntityId === 'cell_mitochondrion'
                      ? 'bg-[#14263D] text-white border-[#14263D]'
                      : 'bg-white/95 text-[#14263D] border-[#CBD5E1] hover:border-[#2878C8]'
                  }`}
                >
                  Mitochondrion
                </button>
                <button
                  type="button"
                  onClick={onZoomToMitochondrion}
                  className="pointer-events-auto px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap bg-[#2878C8] text-white border border-[#1E62A8] hover:bg-[#1E62A8] rounded-md shadow-sm transition-colors"
                >
                  Zoom In →
                </button>
              </div>
            ) : (
              <div className="px-3 py-1 text-xs font-semibold whitespace-nowrap bg-[#14263D] text-white rounded-md shadow-sm">
                Target: Mitochondrion
              </div>
            )}
          </SceneLabel>
        </>
      )}
    </group>
  );
}
