import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './LabelSystem';
import { createBiologicalMembraneMaps, createSoftShadowTexture } from './biologicalTextures';
import {
  buildCristaeWallGeometry,
  createCristaeContourShape,
  MatrixGelVolume,
} from './MatrixGelVolume';
import type { EntityId, MitoZoomPhase } from '../types/simulation';

interface MitochondrionModelProps {
  selectedEntityId: EntityId | null;
  onSelectEntity: (id: EntityId) => void;
  onEnterETC: () => void;
  showLabels: boolean;
  isPlaying: boolean;
  speed: number;
  presentationMode: boolean;
  mitoZoomPhase: MitoZoomPhase;
}

const _dummy = new THREE.Object3D();

export function MitochondrionModel({
  selectedEntityId,
  onSelectEntity,
  onEnterETC,
  showLabels,
  isPlaying,
  speed,
  presentationMode,
  mitoZoomPhase,
}: MitochondrionModelProps) {
  const groupRef = useRef<THREE.Group>(null);
  const imsProtonsRef = useRef<THREE.InstancedMesh>(null);
  const f1ParticlesRef = useRef<THREE.InstancedMesh>(null);
  const porinsRef = useRef<THREE.InstancedMesh>(null);
  const etcBeaconRingRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState<EntityId | null>(null);

  useEffect(() => {
    document.body.dataset.hover3d = hovered ? 'true' : 'false';
    return () => {
      document.body.dataset.hover3d = 'false';
    };
  }, [hovered]);

  // High-detail procedural biological PBR textures
  const textures = useMemo(() => {
    const outerMaps = createBiologicalMembraneMaps({
      baseColor: '#4F7BA8',
      secondaryColor: '#77A4CE',
      accentColor: '#2E537A',
      seed: 101,
      repeatX: 4,
      repeatY: 2,
      cellCount: 380,
      veinCount: 24,
    });
    const innerMaps = createBiologicalMembraneMaps({
      baseColor: '#239B8F',
      secondaryColor: '#4CC2B6',
      accentColor: '#146960',
      seed: 207,
      repeatX: 4,
      repeatY: 3,
      cellCount: 340,
      veinCount: 20,
    });
    const shadowTex = createSoftShadowTexture();
    return { outerMaps, innerMaps, shadowTex };
  }, []);

  useEffect(() => {
    return () => {
      textures.outerMaps.dispose();
      textures.innerMaps.dispose();
      textures.shadowTex.dispose();
    };
  }, [textures]);

  const { outerLowerGeo, outerUpperCapGeo, imsCavityGeo, cristaeShape, cristaeWallGeo } =
    useMemo(() => {
      const lowerShell = new THREE.SphereGeometry(
        1,
        64,
        40,
        0,
        Math.PI * 2,
        Math.PI * 0.44,
        Math.PI * 0.56,
      );
      lowerShell.scale(4.68, 2.08, 2.28);

      const upperCanopy = new THREE.SphereGeometry(
        1,
        56,
        30,
        Math.PI * 0.95,
        Math.PI * 1.1,
        0,
        Math.PI * 0.48,
      );
      upperCanopy.scale(4.68, 2.08, 2.28);

      const imsFloor = new THREE.SphereGeometry(
        1,
        52,
        30,
        0,
        Math.PI * 2,
        Math.PI * 0.47,
        Math.PI * 0.53,
      );
      imsFloor.scale(4.34, 1.84, 2.0);

      // Hollow, continuous 3D inner-membrane cristae ribbon wall opening directly onto the 3D gel matrix
      const contourShape = createCristaeContourShape();
      const wallGeo = buildCristaeWallGeometry(contourShape);

      return {
        outerLowerGeo: lowerShell,
        outerUpperCapGeo: upperCanopy,
        imsCavityGeo: imsFloor,
        cristaeShape: contourShape,
        cristaeWallGeo: wallGeo,
      };
    }, []);

  useEffect(() => {
    return () => {
      outerLowerGeo.dispose();
      outerUpperCapGeo.dispose();
      imsCavityGeo.dispose();
      cristaeWallGeo.dispose();
    };
  }, [outerLowerGeo, outerUpperCapGeo, imsCavityGeo, cristaeWallGeo]);

  // Miniature elementary F1 ATP synthase stalks studding the exact sculpted cristae wall rim
  const f1CristaeDots = useMemo(() => {
    const pts = cristaeShape.getSpacedPoints(48);
    const spots: Array<[number, number, number]> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      spots.push([pts[i].x, 0.485, pts[i].y]);
    }
    return spots;
  }, [cristaeShape]);

  // Outer membrane VDAC / Porin channel complexes
  const porinCoords = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const x = Math.cos(a) * 4.52;
      const z = Math.sin(a) * 2.18;
      const y = -0.35 - (i % 3) * 0.28;
      arr.push([x, y, z]);
    }
    return arr;
  }, []);

  const protonSeeds = useMemo(() => {
    const arr: Array<{ angle: number; radiusX: number; radiusZ: number; yOff: number; phase: number }> = [];
    for (let i = 0; i < 58; i++) {
      const angle = (i / 58) * Math.PI * 2;
      arr.push({
        angle,
        radiusX: 4.14 + (i % 3) * 0.08,
        radiusZ: 1.74 + (i % 2) * 0.1,
        yOff: -0.2 + ((i * 19) % 100) / 200,
        phase: i * 0.37,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    if (f1ParticlesRef.current) {
      f1CristaeDots.forEach(([x, y, z], idx) => {
        _dummy.position.set(x, y, z);
        _dummy.scale.setScalar(0.044);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        f1ParticlesRef.current!.setMatrixAt(idx, _dummy.matrix);
      });
      f1ParticlesRef.current.instanceMatrix.needsUpdate = true;
      f1ParticlesRef.current.computeBoundingSphere();
    }
    if (porinsRef.current) {
      porinCoords.forEach(([x, y, z], idx) => {
        _dummy.position.set(x, y, z);
        _dummy.lookAt(x * 2, y * 1.4, z * 2);
        _dummy.scale.setScalar(0.11);
        _dummy.updateMatrix();
        porinsRef.current!.setMatrixAt(idx, _dummy.matrix);
      });
      porinsRef.current.instanceMatrix.needsUpdate = true;
      porinsRef.current.computeBoundingSphere();
    }
  }, [f1CristaeDots, porinCoords]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();

    if (groupRef.current && isPlaying && mitoZoomPhase === 'idle') {
      groupRef.current.position.y = 0.1 + Math.sin(t * 0.8 * speed) * 0.05;
    }

    if (etcBeaconRingRef.current) {
      etcBeaconRingRef.current.rotation.z = t * 1.1;
      const pulse =
        mitoZoomPhase === 'diving-to-cristae'
          ? 1.15 + Math.sin(t * 8) * 0.12
          : 1 + Math.sin(t * 2.8) * 0.06;
      etcBeaconRingRef.current.scale.set(pulse, pulse, 1);
    }

    if (imsProtonsRef.current) {
      protonSeeds.forEach((p, idx) => {
        const flowOffset = isPlaying ? t * 0.35 * speed : 0;
        const a = p.angle + flowOffset * 0.25;
        const x = Math.cos(a) * p.radiusX;
        const z = Math.sin(a) * p.radiusZ;
        const y = p.yOff + Math.sin(t * 1.4 + p.phase) * 0.08;
        _dummy.position.set(x, y, z);
        _dummy.scale.setScalar(0.052);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        imsProtonsRef.current!.setMatrixAt(idx, _dummy.matrix);
      });
      imsProtonsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const isSelected = (id: EntityId) => selectedEntityId === id || hovered === id;
  const isDiving = mitoZoomPhase === 'diving-to-cristae';

  return (
    <group ref={groupRef} position={[0, 0.1, 0]}>
      {/* Realistic soft radial contact shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.38, 0]}>
        <planeGeometry args={[13.2, 8.2]} />
        <meshBasicMaterial map={textures.shadowTex} transparent depthWrite={false} />
      </mesh>

      {/* 1. Outer Mitochondrial Membrane — Bump-Mapped Realistic Lipid Shell */}
      <mesh
        geometry={outerLowerGeo}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity('outer_membrane');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('outer_membrane');
        }}
        onPointerOut={() => setHovered(null)}
      >
        <meshPhysicalMaterial
          map={textures.outerMaps.map}
          bumpMap={textures.outerMaps.bumpMap}
          bumpScale={0.08}
          roughnessMap={textures.outerMaps.roughnessMap}
          color={isSelected('outer_membrane') ? '#2878C8' : '#5F8AB8'}
          roughness={0.34}
          metalness={0.05}
          clearcoat={0.34}
          clearcoatRoughness={0.28}
          sheen={0.3}
          sheenColor="#D4EAFF"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Embedded VDAC / Porin Channels on Outer Membrane */}
      <instancedMesh ref={porinsRef} args={[undefined, undefined, porinCoords.length]}>
        <torusGeometry args={[1, 0.36, 8, 16]} />
        <meshStandardMaterial color="#8FB5DC" roughness={0.35} metalness={0.12} />
      </instancedMesh>

      {/* Outer Membrane Cutaway Lip Ring */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, 0.39, 0]}
        scale={[4.6, 2.24, 1]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity('outer_membrane');
        }}
      >
        <torusGeometry args={[1, 0.04, 14, 80]} />
        <meshStandardMaterial color="#8CB0D6" roughness={0.42} metalness={0.06} />
      </mesh>

      {/* Outer Membrane Translucent Rear Canopy */}
      <mesh geometry={outerUpperCapGeo} renderOrder={4}>
        <meshPhysicalMaterial
          color="#86ADDA"
          roughness={0.2}
          metalness={0.02}
          transparent
          opacity={0.22}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 2. Intermembrane Space Cavity */}
      <mesh
        geometry={imsCavityGeo}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity('intermembrane_space');
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('intermembrane_space');
        }}
        onPointerOut={() => setHovered(null)}
      >
        <meshStandardMaterial
          color={isSelected('intermembrane_space') ? '#9DD4E8' : '#C5DFEE'}
          roughness={0.58}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Instanced H+ ions flowing softly within the Intermembrane Space */}
      <instancedMesh
        ref={imsProtonsRef}
        args={[undefined, undefined, protonSeeds.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color="#20A69A" roughness={0.28} metalness={0.12} />
      </instancedMesh>

      {/* 3. Hollow Sculpted Inner Mitochondrial Membrane & Cristae Ribbon Walls */}
      <mesh
        geometry={cristaeWallGeo}
        castShadow
        receiveShadow
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity('cristae');
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onEnterETC();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('cristae');
        }}
        onPointerOut={() => setHovered(null)}
      >
        <meshPhysicalMaterial
          map={textures.innerMaps.map}
          bumpMap={textures.innerMaps.bumpMap}
          bumpScale={0.055}
          roughnessMap={textures.innerMaps.roughnessMap}
          color={
            isSelected('cristae') || isSelected('inner_membrane') || isDiving
              ? '#1C9488'
              : '#28A699'
          }
          roughness={0.34}
          metalness={0.05}
          clearcoat={0.3}
          clearcoatRoughness={0.32}
          sheen={0.25}
          sheenColor="#A6EBE3"
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Miniature F1 ATP Synthase Elementary Particles studding the Cristae Ridges */}
      <instancedMesh ref={f1ParticlesRef} args={[undefined, undefined, f1CristaeDots.length]}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color="#D69E3E" roughness={0.32} metalness={0.32} />
      </instancedMesh>

      {/* ACTIVE ETC SITE BEACON ON CRISTAE WALL (Exact Zoom-In Target!) */}
      <group
        position={[0.83, 0.52, 0.26]}
        onClick={(e) => {
          e.stopPropagation();
          onSelectEntity('inner_membrane');
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onEnterETC();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered('inner_membrane');
        }}
        onPointerOut={() => setHovered(null)}
      >
        <mesh ref={etcBeaconRingRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.42, 0.54, 40]} />
          <meshBasicMaterial color={isDiving ? '#20A69A' : '#2878C8'} side={THREE.DoubleSide} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <circleGeometry args={[0.42, 32]} />
          <meshBasicMaterial
            color={isDiving ? '#20A69A' : '#2878C8'}
            transparent
            opacity={isDiving ? 0.3 : 0.16}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* 4. 3D Volumetric Mitochondrial Matrix with Thick Flowing Viscous Gel */}
      <MatrixGelVolume
        cristaeShape={cristaeShape}
        isSelected={isSelected('matrix')}
        isPlaying={isPlaying}
        speed={speed}
        onSelect={() => onSelectEntity('matrix')}
        onHoverChange={(isOver) => setHovered(isOver ? 'matrix' : null)}
      />

      {/* Clean Scientific 3D Labels (hidden during active cristae zoom-dive) */}
      {showLabels && !isDiving && (
        <>
          <SceneLabel position={[-4.2, 1.05, 0.8]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('outer_membrane')}
              className={`pointer-events-auto px-2.5 py-1 text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                selectedEntityId === 'outer_membrane'
                  ? 'bg-[#14263D] text-white border-[#14263D]'
                  : 'bg-white/95 text-[#14263D] border-[#CBD5E1] hover:border-[#2878C8]'
              }`}
              style={{ borderRadius: '6px' }}
            >
              Outer Membrane
            </button>
          </SceneLabel>

          <SceneLabel position={[-3.3, 0.32, 1.95]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('intermembrane_space')}
              className={`pointer-events-auto px-2.5 py-1 text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                selectedEntityId === 'intermembrane_space'
                  ? 'bg-[#14263D] text-white border-[#14263D]'
                  : 'bg-white/95 text-[#14263D] border-[#CBD5E1] hover:border-[#2878C8]'
              }`}
              style={{ borderRadius: '6px' }}
            >
              Intermembrane Space
            </button>
          </SceneLabel>

          <SceneLabel position={[-1.4, 0.9, -1.25]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('cristae')}
              className={`pointer-events-auto px-2.5 py-1 text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                selectedEntityId === 'cristae'
                  ? 'bg-[#14263D] text-white border-[#14263D]'
                  : 'bg-white/95 text-[#14263D] border-[#CBD5E1] hover:border-[#20A69A]'
              }`}
              style={{ borderRadius: '6px' }}
            >
              Cristae (Inner Membrane)
            </button>
          </SceneLabel>

          <SceneLabel position={[2.4, 0.65, -1.1]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('matrix')}
              className={`pointer-events-auto px-2.5 py-1 text-[11px] font-medium whitespace-nowrap border transition-colors cursor-pointer ${
                selectedEntityId === 'matrix'
                  ? 'bg-[#14263D] text-white border-[#14263D]'
                  : 'bg-white/95 text-[#14263D] border-[#CBD5E1] hover:border-[#2878C8]'
              }`}
              style={{ borderRadius: '6px' }}
            >
              Mitochondrial Matrix
            </button>
          </SceneLabel>

          {!presentationMode && (
            <SceneLabel position={[0.85, 1.25, 0.48]} center>
              <button
                type="button"
                onClick={onEnterETC}
                className="pointer-events-auto px-3 py-1.5 text-xs font-semibold whitespace-nowrap bg-[#2878C8] text-white border border-[#1E62A8] hover:bg-[#1E62A8] transition-colors cursor-pointer shadow-sm"
                style={{ borderRadius: '6px' }}
              >
                Zoom into Cristae ETC Site →
              </button>
            </SceneLabel>
          )}
        </>
      )}
    </group>
  );
}
