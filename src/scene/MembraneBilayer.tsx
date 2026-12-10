import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './LabelSystem';
import { ETCMatrixGelBed } from './MatrixGelVolume';
import { COMPLEX_POSITIONS } from '../data/biochemistry';
import type { SimulationMetrics } from '../types/simulation';

interface MembraneBilayerProps {
  metrics: SimulationMetrics;
  showLabels: boolean;
  isPlaying: boolean;
  speed: number;
  hasUCP1Channel: boolean;
}

const _dummy = new THREE.Object3D();

interface LipidNode {
  x: number;
  z: number;
  phase: number;
}

export function MembraneBilayer({
  metrics,
  showLabels,
  isPlaying,
  speed,
  hasUCP1Channel,
}: MembraneBilayerProps) {
  const upperHeadsRef = useRef<THREE.InstancedMesh>(null);
  const lowerHeadsRef = useRef<THREE.InstancedMesh>(null);
  const tailsRef = useRef<THREE.InstancedMesh>(null);

  // Build lipid lattice leaving clean recessed pockets around transmembrane complexes
  const lipidNodes = useMemo<LipidNode[]>(() => {
    const nodes: LipidNode[] = [];
    const cutouts: Array<{ x: number; z: number; rx: number; rz: number }> = [
      { x: COMPLEX_POSITIONS.complex_i[0], z: 0, rx: 1.48, rz: 1.05 },
      { x: COMPLEX_POSITIONS.complex_iii[0], z: 0, rx: 1.15, rz: 0.95 },
      { x: COMPLEX_POSITIONS.complex_iv[0], z: 0, rx: 1.15, rz: 0.95 },
      { x: COMPLEX_POSITIONS.atp_synthase[0], z: 0, rx: 1.25, rz: 1.05 },
      { x: COMPLEX_POSITIONS.ant[0], z: 0, rx: 0.95, rz: 0.85 },
    ];
    if (hasUCP1Channel) {
      cutouts.push({ x: COMPLEX_POSITIONS.uncoupler_zone[0], z: 0, rx: 0.9, rz: 0.85 });
    }

    const xMin = -10.4;
    const xMax = 11.4;
    const zMin = -2.2;
    const zMax = 2.2;
    const stepX = 0.56;
    const stepZ = 0.55;

    let row = 0;
    for (let z = zMin; z <= zMax; z += stepZ) {
      const xOffset = (row % 2) * (stepX * 0.5);
      for (let x = xMin + xOffset; x <= xMax; x += stepX) {
        let insideComplex = false;
        for (const c of cutouts) {
          const dx = (x - c.x) / c.rx;
          const dz = (z - c.z) / c.rz;
          if (dx * dx + dz * dz < 1.0) {
            insideComplex = true;
            break;
          }
        }
        if (!insideComplex) {
          nodes.push({ x, z, phase: x * 0.55 + z * 0.8 });
        }
      }
      row++;
    }
    return nodes;
  }, [hasUCP1Channel]);

  // Populate initial static matrices and gentle fluid-mosaic thermal undulation
  useEffect(() => {
    if (!upperHeadsRef.current || !lowerHeadsRef.current || !tailsRef.current) return;
    lipidNodes.forEach((node, i) => {
      _dummy.position.set(node.x, 0.54, node.z);
      _dummy.scale.setScalar(0.18);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      upperHeadsRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(node.x, -0.54, node.z);
      _dummy.updateMatrix();
      lowerHeadsRef.current!.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(node.x, 0, node.z);
      _dummy.scale.set(0.055, 0.88, 0.055);
      _dummy.updateMatrix();
      tailsRef.current!.setMatrixAt(i, _dummy.matrix);
    });
    upperHeadsRef.current.instanceMatrix.needsUpdate = true;
    lowerHeadsRef.current.instanceMatrix.needsUpdate = true;
    tailsRef.current.instanceMatrix.needsUpdate = true;
    upperHeadsRef.current.computeBoundingSphere();
    lowerHeadsRef.current.computeBoundingSphere();
    tailsRef.current.computeBoundingSphere();
  }, [lipidNodes]);

  useFrame((state) => {
    if (!isPlaying || !upperHeadsRef.current || !lowerHeadsRef.current) return;
    const t = state.clock.getElapsedTime() * speed;
    for (let i = 0; i < lipidNodes.length; i++) {
      const node = lipidNodes[i];
      const wave = Math.sin(t * 1.4 + node.phase) * 0.022;
      _dummy.position.set(node.x, 0.54 + wave, node.z);
      _dummy.scale.setScalar(0.18);
      _dummy.rotation.set(0, 0, 0);
      _dummy.updateMatrix();
      upperHeadsRef.current.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(node.x, -0.54 + wave, node.z);
      _dummy.updateMatrix();
      lowerHeadsRef.current.setMatrixAt(i, _dummy.matrix);
    }
    upperHeadsRef.current.instanceMatrix.needsUpdate = true;
    lowerHeadsRef.current.instanceMatrix.needsUpdate = true;
  });

  // Subtle IMS tint intensifies cleanly when proton gradient is high
  const imsOpacity = 0.04 + metrics.imsGradient * 0.08;

  return (
    <group>
      {/* Upper Phospholipid Hydrophilic Heads (IMS leaflet) */}
      <instancedMesh
        ref={upperHeadsRef}
        args={[undefined, undefined, lipidNodes.length]}
        frustumCulled={false}
        receiveShadow
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color="#B7CBE0" roughness={0.45} metalness={0.04} />
      </instancedMesh>

      {/* Lower Phospholipid Hydrophilic Heads (Matrix leaflet) */}
      <instancedMesh
        ref={lowerHeadsRef}
        args={[undefined, undefined, lipidNodes.length]}
        frustumCulled={false}
        receiveShadow
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color="#C8D6E5" roughness={0.48} metalness={0.04} />
      </instancedMesh>

      {/* Hydrophobic Fatty-Acid Acyl Chains */}
      <instancedMesh
        ref={tailsRef}
        args={[undefined, undefined, lipidNodes.length]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#DCE5EE" roughness={0.75} metalness={0.0} />
      </instancedMesh>

      {/* Translucent Hydrophobic Core Band (makes CoQ path clearly visible) */}
      <mesh position={[0.5, 0, 0]} renderOrder={1}>
        <boxGeometry args={[22.4, 0.82, 4.4]} />
        <meshStandardMaterial
          color="#E5EDF5"
          roughness={0.85}
          transparent
          opacity={0.34}
          depthWrite={false}
        />
      </mesh>

      {/* Subtle Intermembrane Space (IMS) Compartment Backdrop */}
      <mesh position={[0.5, 2.35, -2.45]}>
        <planeGeometry args={[23.2, 3.2]} />
        <meshBasicMaterial
          color={metrics.imsGradient > 0.85 ? '#20A69A' : '#2878C8'}
          transparent
          opacity={imsOpacity}
          depthWrite={false}
        />
      </mesh>

      {/* 3D Thick Flowing Viscous Matrix Gel Volume (N-side Compartment) */}
      <ETCMatrixGelBed isPlaying={isPlaying} speed={speed} />

      {/* Subtle Warm Matrix Compartment Backdrop */}
      <mesh position={[0.5, -2.35, -2.45]}>
        <planeGeometry args={[23.2, 3.2]} />
        <meshBasicMaterial color="#E6D2A8" transparent opacity={0.1} depthWrite={false} />
      </mesh>

      {/* Spatial Orientation Labels */}
      {showLabels && (
        <>
          <SceneLabel position={[-10.2, 2.85, -1.5]} center>
            <div className="px-2.5 py-1 bg-white/95 border border-[#E2E8F0] text-[11px] font-semibold text-[#14263D] whitespace-nowrap select-none pointer-events-none rounded-md">
              Intermembrane Space (IMS) · P-side
            </div>
          </SceneLabel>

          <SceneLabel position={[-10.2, 0.0, 2.55]} center>
            <div className="px-2 py-0.5 bg-white/95 border border-[#E2E8F0] text-[10px] font-medium text-[#475569] whitespace-nowrap select-none pointer-events-none rounded-md">
              Inner Mitochondrial Membrane
            </div>
          </SceneLabel>

          <SceneLabel position={[-10.2, -2.85, -1.5]} center>
            <div className="px-2.5 py-1 bg-white/95 border border-[#E2E8F0] text-[11px] font-semibold text-[#14263D] whitespace-nowrap select-none pointer-events-none rounded-md">
              Mitochondrial Matrix · N-side
            </div>
          </SceneLabel>
        </>
      )}
    </group>
  );
}
