import { useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './LabelSystem';
import { COMPLEX_POSITIONS, INHIBITORS, UNCOUPLERS } from '../data/biochemistry';
import type { ExperimentMode, InhibitorId, UncouplerId } from '../types/simulation';

interface ExperimentOverlaysProps {
  experimentMode: ExperimentMode;
  activeInhibitorId: InhibitorId | null;
  activeUncouplerId: UncouplerId | null;
  isPlaying: boolean;
  speed: number;
  showLabels: boolean;
}

const _dummy = new THREE.Object3D();

export function ExperimentOverlays({
  experimentMode,
  activeInhibitorId,
  activeUncouplerId,
  isPlaying,
  speed,
  showLabels,
}: ExperimentOverlaysProps) {
  const inhibitorGroupRef = useRef<THREE.Group>(null);
  const leakProtonsRef = useRef<THREE.InstancedMesh>(null);
  const shuttlesRef = useRef<THREE.Group>(null);
  const heatRingsRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  const activeInhibitor =
    experimentMode === 'inhibitor' && activeInhibitorId ? INHIBITORS[activeInhibitorId] : null;
  const activeUncoupler =
    experimentMode === 'uncoupler' && activeUncouplerId ? UNCOUPLERS[activeUncouplerId] : null;
  const isUCP1 = activeUncoupler?.id === 'thermogenin';

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05) * (isPlaying ? speed : 0);
    phaseRef.current += dt;
    const t = phaseRef.current;

    // Gentle schematic docking oscillation for inhibitor marker
    if (inhibitorGroupRef.current && activeInhibitor) {
      const [bx, by, bz] = activeInhibitor.bindingPosition;
      inhibitorGroupRef.current.position.set(
        bx,
        by + Math.sin(state.clock.getElapsedTime() * 2.2) * 0.035,
        bz,
      );
      inhibitorGroupRef.current.rotation.y = state.clock.getElapsedTime() * 0.55;
    }

    // Uncoupling: rapid proton leak torrent across membrane + shuttles + heat rings
    if (activeUncoupler) {
      const ux = COMPLEX_POSITIONS.uncoupler_zone[0];

      if (leakProtonsRef.current) {
        const count = 18;
        for (let i = 0; i < count; i++) {
          const u = (t * 0.95 + i / count) % 1;
          const y = THREE.MathUtils.lerp(2.15, -2.05, u);
          const spreadX = isUCP1
            ? Math.sin(i * 2.1) * 0.14
            : ((i % 4) - 1.5) * 0.36;
          const spreadZ = isUCP1
            ? Math.cos(i * 2.1) * 0.14
            : Math.sin(i * 1.7) * 0.32;
          _dummy.position.set(ux + spreadX, y, 0.35 + spreadZ);
          _dummy.scale.setScalar(0.095);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          leakProtonsRef.current.setMatrixAt(i, _dummy.matrix);
        }
        leakProtonsRef.current.instanceMatrix.needsUpdate = true;
      }

      if (shuttlesRef.current && !isUCP1) {
        shuttlesRef.current.children.forEach((child, idx) => {
          const cycle = Math.sin(t * 2.8 + idx * 1.55);
          child.position.y = cycle * 0.85;
          child.rotation.z = cycle * 0.4;
        });
      }

      if (heatRingsRef.current) {
        heatRingsRef.current.children.forEach((child, idx) => {
          const u = (t * 0.65 + idx / 4) % 1;
          child.position.y = -0.3 + u * 2.9;
          const scale = 0.55 + u * 1.55;
          child.scale.set(scale, scale, 1);
          const mesh = child as THREE.Mesh;
          const mat = mesh.material as THREE.MeshBasicMaterial;
          mat.opacity = (1 - u) * 0.52;
        });
      }
    }
  });

  const ux = COMPLEX_POSITIONS.uncoupler_zone[0];

  return (
    <group>
      {/* ============================================================
          SCHEMATIC INHIBITOR DOCKING OVERLAY
      ============================================================ */}
      {activeInhibitor && (
        <group>
          <group ref={inhibitorGroupRef} position={activeInhibitor.bindingPosition}>
            {/* Schematic inhibitor molecule (faceted coral crystal) */}
            <mesh castShadow>
              <dodecahedronGeometry args={[0.3, 0]} />
              <meshPhysicalMaterial
                color="#DB6872"
                roughness={0.28}
                metalness={0.18}
                clearcoat={0.3}
              />
            </mesh>
            {/* Geometric obstruction collar */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.48, 0.045, 10, 28]} />
              <meshStandardMaterial color="#C04A55" roughness={0.35} metalness={0.25} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[0.88, 0.06, 0.06]} />
              <meshStandardMaterial color="#C04A55" roughness={0.35} />
            </mesh>
          </group>

          {showLabels && (
            <SceneLabel
              position={[
                activeInhibitor.bindingPosition[0],
                activeInhibitor.bindingPosition[1] + 0.92,
                activeInhibitor.bindingPosition[2] + 0.25,
              ]}
              center
            >
              <div className="px-2.5 py-1 bg-[#DB6872] text-white border border-[#B94D57] rounded-md text-[11px] font-semibold whitespace-nowrap shadow-sm pointer-events-none">
                {activeInhibitor.name}
                {activeInhibitor.shortFormula ? ` (${activeInhibitor.shortFormula})` : ''} · Blocked
              </div>
            </SceneLabel>
          )}
        </group>
      )}

      {/* ============================================================
          UNCOUPLING SIMULATION OVERLAY (PROTON LEAK + HEAT DISSIPATION)
      ============================================================ */}
      {activeUncoupler && (
        <group>
          {/* Thermogenin (UCP1) integral membrane proton channel OR Protonophore shuttles */}
          {isUCP1 ? (
            <group position={[ux, 0, 0]}>
              <mesh position={[-0.24, 0, 0]} castShadow>
                <capsuleGeometry args={[0.25, 0.98, 10, 18]} />
                <meshPhysicalMaterial color="#D97B48" roughness={0.36} metalness={0.12} clearcoat={0.2} />
              </mesh>
              <mesh position={[0.24, 0, 0]} castShadow>
                <capsuleGeometry args={[0.25, 0.98, 10, 18]} />
                <meshPhysicalMaterial color="#C9683A" roughness={0.36} metalness={0.12} clearcoat={0.2} />
              </mesh>
              {/* Open central channel rim */}
              <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.56, 0]}>
                <torusGeometry args={[0.32, 0.045, 10, 24]} />
                <meshStandardMaterial color="#E08B5A" roughness={0.3} />
              </mesh>
            </group>
          ) : (
            <group ref={shuttlesRef} position={[ux, 0, 0.35]}>
              {[-0.55, -0.18, 0.18, 0.55].map((xOff, idx) => (
                <group key={idx} position={[xOff, 0, (idx % 2 === 0 ? 1 : -1) * 0.22]}>
                  <mesh>
                    <cylinderGeometry args={[0.17, 0.17, 0.09, 6]} />
                    <meshStandardMaterial color="#D97B48" roughness={0.3} metalness={0.25} />
                  </mesh>
                </group>
              ))}
            </group>
          )}

          {/* Rapid Downward Proton Leak Guide */}
          <group position={[ux, 0, 0.65]}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 3.0, 8]} />
              <meshBasicMaterial color="#D97B48" transparent opacity={0.55} />
            </mesh>
            <mesh position={[0, -1.55, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.15, 0.34, 12]} />
              <meshBasicMaterial color="#D97B48" />
            </mesh>
          </group>

          {/* Instanced Torrent of Leaking Protons */}
          <instancedMesh ref={leakProtonsRef} args={[undefined, undefined, 18]} frustumCulled={false}>
            <sphereGeometry args={[1, 10, 10]} />
            <meshStandardMaterial color="#20A69A" roughness={0.25} metalness={0.12} />
          </instancedMesh>

          {/* Expanding Thermal Dissipation Rings (Energy Released as Heat) */}
          <group ref={heatRingsRef} position={[ux, 0, 0]}>
            {[0, 1, 2, 3].map((idx) => (
              <mesh key={idx} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.54, 36]} />
                <meshBasicMaterial
                  color="#D97B48"
                  transparent
                  opacity={0.35}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            ))}
          </group>

          {showLabels && (
            <>
              <SceneLabel position={[ux, 2.35, 0.2]} center>
                <div className="px-2.5 py-1 bg-[#B8572B] text-white border border-[#9A441E] rounded-md text-[11px] font-semibold whitespace-nowrap shadow-sm pointer-events-none">
                  {activeUncoupler.name} · H⁺ Leak → Heat
                </div>
              </SceneLabel>
              <SceneLabel position={[ux, -2.05, 0.55]} center>
                <div className="px-2 py-0.5 bg-white/95 text-[#9A441E] border border-[#E7C2AE] rounded-md text-[10px] font-mono font-medium whitespace-nowrap pointer-events-none">
                  Bypasses ATP Synthase · Energy Released as Heat
                </div>
              </SceneLabel>
            </>
          )}
        </group>
      )}
    </group>
  );
}
