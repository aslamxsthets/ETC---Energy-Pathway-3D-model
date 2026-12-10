import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './LabelSystem';
import { COMPLEX_POSITIONS } from '../data/biochemistry';
import type { EntityId, SimulationMetrics } from '../types/simulation';

interface ETCComplexesProps {
  metrics: SimulationMetrics;
  selectedEntityId: EntityId | null;
  onSelectEntity: (id: EntityId) => void;
  showLabels: boolean;
  isPlaying: boolean;
  speed: number;
  presentationMode: boolean;
}

const CORAL_BLOCKED = '#DB6872';
const SCI_BLUE = '#2878C8';
const SCI_TEAL = '#20A69A';
const DEEP_BLUE = '#1F5FA0';
const SLATE_PROTEIN = '#4D7EA8';

export function ETCComplexes({
  metrics,
  selectedEntityId,
  onSelectEntity,
  showLabels,
  isPlaying,
  speed,
  presentationMode,
}: ETCComplexesProps) {
  const [hovered, setHovered] = useState<EntityId | null>(null);

  const atpRotorRef = useRef<THREE.Group>(null);
  const f1CrownRef = useRef<THREE.Group>(null);
  const antLeftLobeRef = useRef<THREE.Mesh>(null);
  const antRightLobeRef = useRef<THREE.Mesh>(null);
  const cytCRef1 = useRef<THREE.Group>(null);
  const cytCRef2 = useRef<THREE.Group>(null);
  const coqGroupRef = useRef<THREE.Group>(null);

  useEffect(() => {
    document.body.dataset.hover3d = hovered ? 'true' : 'false';
    return () => {
      document.body.dataset.hover3d = 'false';
    };
  }, [hovered]);

  // Build reusable curved peripheral stator stalk for ATP Synthase
  const statorCurveGeo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.68, 0.45, 0.05),
      new THREE.Vector3(1.06, -0.35, 0.12),
      new THREE.Vector3(1.02, -1.65, 0.08),
      new THREE.Vector3(0.58, -2.42, 0.0),
    ]);
    return new THREE.TubeGeometry(curve, 24, 0.085, 10, false);
  }, []);

  useEffect(() => {
    return () => {
      statorCurveGeo.dispose();
    };
  }, [statorCurveGeo]);

  // Precomputed 10 c-ring angles for F0 rotary turbine
  const cRingAngles = useMemo(
    () => Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2),
    [],
  );

  // Precomputed 6 F1 alpha/beta hexamer angles
  const f1Angles = useMemo(
    () => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2),
    [],
  );

  const rotorPhaseRef = useRef(0);
  const cytPhaseRef = useRef(0);
  const coqPhaseRef = useRef(0);
  const antPhaseRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (!isPlaying) return;
    const dt = Math.min(rawDelta, 0.05) * speed;

    // 1. ATP Synthase F0 c-ring & central stalk mechanical rotation
    const rotorVel = metrics.atpSynthaseFlow * 2.6;
    rotorPhaseRef.current += dt * rotorVel;
    if (atpRotorRef.current) {
      atpRotorRef.current.rotation.y = rotorPhaseRef.current;
    }
    if (f1CrownRef.current) {
      // Subtle catalytic conformational breathing synced to rotor steps
      const pulse = metrics.atpSynthaseFlow > 0.08 ? Math.sin(rotorPhaseRef.current * 3) * 0.032 : 0;
      f1CrownRef.current.scale.set(1 + pulse, 1 - pulse * 0.4, 1 + pulse);
    }

    // 2. Cytochrome c shuttling along IMS surface between Complex III (-0.3) and Complex IV (+1.9)
    const cytVel = metrics.iiiToIVFlow * 0.65;
    cytPhaseRef.current = (cytPhaseRef.current + dt * cytVel) % 1;
    const updateCytC = (ref: React.RefObject<THREE.Group | null>, offset: number) => {
      if (!ref.current) return;
      const p = (cytPhaseRef.current + offset) % 1;
      // Forward trip on front arc, return trip slightly behind
      const isForward = p < 0.55;
      const u = isForward ? p / 0.55 : (p - 0.55) / 0.45;
      const x = isForward ? THREE.MathUtils.lerp(-0.4, 1.95, u) : THREE.MathUtils.lerp(1.95, -0.4, u);
      const y = 1.02 + Math.sin(u * Math.PI) * 0.34;
      const z = isForward ? 0.38 : -0.35;
      ref.current.position.set(x, y, z);
    };
    updateCytC(cytCRef1, 0);
    updateCytC(cytCRef2, 0.5);

    // 3. Coenzyme Q lateral diffusion inside hydrophobic membrane core
    const coqVel = Math.max(metrics.coqToIIIFlow, metrics.complexIFlow * 0.4, metrics.complexIIFlow * 0.4) * 0.55;
    coqPhaseRef.current = (coqPhaseRef.current + dt * coqVel) % 1;
    if (coqGroupRef.current) {
      coqGroupRef.current.children.forEach((child, idx) => {
        const p = (coqPhaseRef.current + idx * 0.25) % 1;
        const startX = idx % 2 === 0 ? -6.3 : -4.2;
        const endX = -1.95;
        const forward = p < 0.6;
        const u = forward ? p / 0.6 : (p - 0.6) / 0.4;
        const x = forward ? THREE.MathUtils.lerp(startX, endX, u) : THREE.MathUtils.lerp(endX, startX, u);
        const z = forward ? 0.45 - idx * 0.12 : -0.48 + idx * 0.1;
        const y = Math.sin(u * Math.PI * 2 + idx) * 0.1;
        child.position.set(x, y, z);
      });
    }

    // 4. ANT alternating-access conformational rocking
    const antVel = metrics.antFlow * 2.2;
    antPhaseRef.current += dt * antVel;
    const tilt = metrics.antFlow > 0.05 ? Math.sin(antPhaseRef.current) * 0.11 : 0;
    if (antLeftLobeRef.current && antRightLobeRef.current) {
      antLeftLobeRef.current.rotation.z = 0.08 + tilt;
      antRightLobeRef.current.rotation.z = -0.08 - tilt;
    }
  });

  const getComplexColor = (id: EntityId, baseColor: string) => {
    if (metrics.blockedTarget === id) return CORAL_BLOCKED;
    if (selectedEntityId === id || hovered === id) return '#1B64B0';
    return baseColor;
  };

  const makeInteractive = (id: EntityId) => ({
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      onSelectEntity(id);
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHovered(id);
    },
    onPointerOut: () => setHovered(null),
  });

  const isHighlighted = (id: EntityId) =>
    selectedEntityId === id || hovered === id || metrics.blockedTarget === id;

  return (
    <group>
      {/* ============================================================
          COMPLEX I — NADH Dehydrogenase (L-shaped transmembrane + matrix arm)
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.complex_i} {...makeInteractive('complex_i')}>
        {/* Membrane-embedded proton-pumping domain (4 sculpted helical columns) */}
        <mesh position={[-0.42, 0.05, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.38, 1.05, 10, 20]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_i', SCI_BLUE)}
            roughness={0.34}
            metalness={0.08}
            clearcoat={0.22}
          />
        </mesh>
        <mesh position={[0.25, 0.05, 0.1]} castShadow receiveShadow>
          <capsuleGeometry args={[0.42, 1.12, 10, 20]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_i', '#3182CE')}
            roughness={0.38}
            metalness={0.06}
            clearcoat={0.2}
          />
        </mesh>
        <mesh position={[0.78, 0.02, -0.08]} castShadow receiveShadow>
          <capsuleGeometry args={[0.34, 0.96, 10, 18]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_i', DEEP_BLUE)}
            roughness={0.42}
            metalness={0.1}
          />
        </mesh>

        {/* Hydrophilic Matrix Arm (distinct L-shape extending into Matrix) */}
        <group position={[-0.38, -1.22, 0.12]} rotation={[0, 0, 0.24]}>
          <mesh castShadow receiveShadow>
            <capsuleGeometry args={[0.46, 1.25, 12, 22]} />
            <meshPhysicalMaterial
              color={getComplexColor('complex_i', '#246DB5')}
              roughness={0.36}
              metalness={0.08}
              clearcoat={0.25}
            />
          </mesh>
          {/* FMN / NADH catalytic docking head */}
          <mesh position={[-0.08, -0.82, 0.14]} castShadow>
            <sphereGeometry args={[0.42, 22, 22]} />
            <meshStandardMaterial color="#3E8EDE" roughness={0.32} metalness={0.12} />
          </mesh>
          {/* Internal Fe-S redox relay beads (metallic gold-bronze accent) */}
          {[-0.45, -0.1, 0.25, 0.58].map((yOff, i) => (
            <mesh key={i} position={[0.14, yOff, 0.42]}>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial color="#D49A3A" roughness={0.25} metalness={0.72} />
            </mesh>
          ))}
        </group>

        {/* Subtle selection halo */}
        {isHighlighted('complex_i') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.85, 0]}>
            <ringGeometry args={[1.15, 1.26, 40]} />
            <meshBasicMaterial
              color={metrics.blockedTarget === 'complex_i' ? CORAL_BLOCKED : SCI_BLUE}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {showLabels && (
          <SceneLabel position={[0.1, 1.85, 0]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('complex_i')}
              className={`pointer-events-auto px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                metrics.blockedTarget === 'complex_i'
                  ? 'bg-[#DB6872] text-white border-[#C5535D]'
                  : selectedEntityId === 'complex_i'
                    ? 'bg-[#14263D] text-white border-[#14263D]'
                    : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
              }`}
            >
              Complex I
            </button>
          </SceneLabel>
        )}
      </group>

      {/* ============================================================
          COMPLEX II — Succinate Dehydrogenase (Matrix-facing, NO H+ pump!)
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.complex_ii} {...makeInteractive('complex_ii')}>
        {/* Membrane anchor subunits (SDHC/SDHD — sits in lower leaflet only) */}
        <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.48, 0.62, 22]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_ii', '#4A899C')}
            roughness={0.44}
            metalness={0.08}
          />
        </mesh>
        {/* Matrix catalytic lobes (SDHA / SDHB) */}
        <mesh position={[-0.22, -0.45, 0.1]} castShadow>
          <sphereGeometry args={[0.44, 22, 22]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_ii', '#569CB0')}
            roughness={0.34}
            metalness={0.06}
            clearcoat={0.18}
          />
        </mesh>
        <mesh position={[0.24, -0.36, -0.06]} castShadow>
          <sphereGeometry args={[0.38, 20, 20]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_ii', '#3D7B8E')}
            roughness={0.4}
            metalness={0.1}
          />
        </mesh>
        {/* FAD & Fe-S relay nodes */}
        <mesh position={[0.02, -0.48, 0.42]}>
          <sphereGeometry args={[0.09, 12, 12]} />
          <meshStandardMaterial color="#D49A3A" roughness={0.25} metalness={0.75} />
        </mesh>
        <mesh position={[0.08, -0.1, 0.4]}>
          <sphereGeometry args={[0.08, 12, 12]} />
          <meshStandardMaterial color="#D49A3A" roughness={0.25} metalness={0.75} />
        </mesh>

        {isHighlighted('complex_ii') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.64, 0]}>
            <ringGeometry args={[0.68, 0.78, 36]} />
            <meshBasicMaterial
              color={metrics.blockedTarget === 'complex_ii' ? CORAL_BLOCKED : '#4A899C'}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {showLabels && (
          <SceneLabel position={[0, -1.35, 0.35]} center>
            <div className="flex flex-col items-center gap-0.5">
              <button
                type="button"
                onClick={() => onSelectEntity('complex_ii')}
                className={`pointer-events-auto px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                  metrics.blockedTarget === 'complex_ii'
                    ? 'bg-[#DB6872] text-white border-[#C5535D]'
                    : selectedEntityId === 'complex_ii'
                      ? 'bg-[#14263D] text-white border-[#14263D]'
                      : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
                }`}
              >
                Complex II
              </button>
              {!presentationMode && (
                <span className="text-[9px] font-mono text-[#64748B] bg-white/90 px-1.5 py-0.2 rounded border border-[#E2E8F0] whitespace-nowrap">
                  0 H⁺ pumped
                </span>
              )}
            </div>
          </SceneLabel>
        )}
      </group>

      {/* ============================================================
          COENZYME Q POOL (Mobile lipid-soluble quinones in membrane core)
      ============================================================ */}
      <group ref={coqGroupRef} {...makeInteractive('coenzyme_q')}>
        {[0, 1, 2, 3].map((idx) => (
          <group key={idx} position={[-3.2 - idx * 0.7, 0, 0.2]}>
            {/* Benzoquinone ring */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.1, 6]} />
              <meshStandardMaterial color="#D9822B" roughness={0.3} metalness={0.28} />
            </mesh>
            {/* Hydrophobic isoprenoid tail */}
            <mesh position={[-0.22, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.035, 0.32, 8]} />
              <meshStandardMaterial color="#E5A95C" roughness={0.5} metalness={0.1} />
            </mesh>
          </group>
        ))}
      </group>
      {showLabels && (
        <SceneLabel position={[-3.25, 0.92, 0.45]} center>
          <button
            type="button"
            onClick={() => onSelectEntity('coenzyme_q')}
            className={`pointer-events-auto px-2 py-0.5 text-[10px] font-mono font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
              selectedEntityId === 'coenzyme_q'
                ? 'bg-[#14263D] text-white border-[#14263D]'
                : 'bg-white/95 text-[#9A5B13] border-[#E2E8F0]'
            }`}
          >
            CoQ
          </button>
        </SceneLabel>
      )}

      {/* ============================================================
          COMPLEX III — Cytochrome bc1 Complex (Dimeric transmembrane complex)
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.complex_iii} {...makeInteractive('complex_iii')}>
        {/* Left & right homodimer transmembrane barrels */}
        <mesh position={[-0.36, 0.06, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.42, 1.32, 12, 22]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_iii', SCI_TEAL)}
            roughness={0.34}
            metalness={0.08}
            clearcoat={0.22}
          />
        </mesh>
        <mesh position={[0.36, 0.06, 0]} castShadow receiveShadow>
          <capsuleGeometry args={[0.42, 1.32, 12, 22]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_iii', '#1B8F84')}
            roughness={0.38}
            metalness={0.08}
            clearcoat={0.22}
          />
        </mesh>
        {/* IMS Rieske Fe-S & Cyt c1 Crown */}
        <mesh position={[0, 0.98, 0.06]} castShadow>
          <sphereGeometry args={[0.46, 22, 22]} />
          <meshStandardMaterial
            color={getComplexColor('complex_iii', '#2CB5A8')}
            roughness={0.32}
            metalness={0.12}
          />
        </mesh>
        {/* Matrix-side core subunits */}
        <mesh position={[0, -0.92, 0]} castShadow>
          <cylinderGeometry args={[0.56, 0.44, 0.56, 24]} />
          <meshStandardMaterial
            color={getComplexColor('complex_iii', '#187B72')}
            roughness={0.48}
            metalness={0.06}
          />
        </mesh>
        {/* Heme bL / bH accent rings */}
        <mesh position={[-0.08, 0.16, 0.42]}>
          <torusGeometry args={[0.12, 0.035, 10, 20]} />
          <meshStandardMaterial color="#B84A52" roughness={0.28} metalness={0.55} />
        </mesh>
        <mesh position={[0.1, -0.28, 0.42]}>
          <torusGeometry args={[0.12, 0.035, 10, 20]} />
          <meshStandardMaterial color="#B84A52" roughness={0.28} metalness={0.55} />
        </mesh>

        {isHighlighted('complex_iii') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.85, 0]}>
            <ringGeometry args={[1.0, 1.12, 40]} />
            <meshBasicMaterial
              color={metrics.blockedTarget === 'complex_iii' ? CORAL_BLOCKED : SCI_TEAL}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {showLabels && (
          <SceneLabel position={[0, 1.92, 0]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('complex_iii')}
              className={`pointer-events-auto px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                metrics.blockedTarget === 'complex_iii'
                  ? 'bg-[#DB6872] text-white border-[#C5535D]'
                  : selectedEntityId === 'complex_iii'
                    ? 'bg-[#14263D] text-white border-[#14263D]'
                    : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
              }`}
            >
              Complex III
            </button>
          </SceneLabel>
        )}
      </group>

      {/* ============================================================
          CYTOCHROME c (Mobile peripheral heme proteins on IMS face)
      ============================================================ */}
      <group {...makeInteractive('cytochrome_c')}>
        <group ref={cytCRef1} position={[0.5, 1.15, 0.35]}>
          <mesh castShadow>
            <sphereGeometry args={[0.25, 20, 20]} />
            <meshPhysicalMaterial
              color={selectedEntityId === 'cytochrome_c' ? '#2878C8' : '#7B9EC2'}
              roughness={0.3}
              metalness={0.12}
              clearcoat={0.25}
            />
          </mesh>
          {/* Heme c prosthetic pocket */}
          <mesh position={[0, 0, 0.21]}>
            <cylinderGeometry args={[0.11, 0.11, 0.06, 16]} />
            <meshStandardMaterial color="#C8535D" roughness={0.25} metalness={0.5} />
          </mesh>
        </group>

        <group ref={cytCRef2} position={[1.2, 1.05, -0.35]}>
          <mesh castShadow>
            <sphereGeometry args={[0.25, 20, 20]} />
            <meshPhysicalMaterial
              color={selectedEntityId === 'cytochrome_c' ? '#2878C8' : '#7B9EC2'}
              roughness={0.3}
              metalness={0.12}
              clearcoat={0.25}
            />
          </mesh>
          <mesh position={[0, 0, 0.21]}>
            <cylinderGeometry args={[0.11, 0.11, 0.06, 16]} />
            <meshStandardMaterial color="#C8535D" roughness={0.25} metalness={0.5} />
          </mesh>
        </group>

        {showLabels && (
          <SceneLabel position={[0.72, 1.65, 0.3]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('cytochrome_c')}
              className={`pointer-events-auto px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                selectedEntityId === 'cytochrome_c'
                  ? 'bg-[#14263D] text-white border-[#14263D]'
                  : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
              }`}
            >
              Cyt c
            </button>
          </SceneLabel>
        )}
      </group>

      {/* ============================================================
          COMPLEX IV — Cytochrome c Oxidase
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.complex_iv} {...makeInteractive('complex_iv')}>
        {/* Core transmembrane subunits I, II, III */}
        <mesh position={[-0.26, 0.04, 0.08]} castShadow receiveShadow>
          <capsuleGeometry args={[0.42, 1.28, 12, 22]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_iv', '#2466AB')}
            roughness={0.34}
            metalness={0.1}
            clearcoat={0.22}
          />
        </mesh>
        <mesh position={[0.32, -0.02, -0.06]} castShadow receiveShadow>
          <capsuleGeometry args={[0.38, 1.2, 12, 20]} />
          <meshPhysicalMaterial
            color={getComplexColor('complex_iv', '#1C548E')}
            roughness={0.4}
            metalness={0.1}
          />
        </mesh>
        {/* IMS CuA Docking Crown */}
        <mesh position={[-0.12, 0.92, 0.04]} castShadow>
          <cylinderGeometry args={[0.42, 0.5, 0.34, 22]} />
          <meshStandardMaterial
            color={getComplexColor('complex_iv', '#367BC2')}
            roughness={0.32}
            metalness={0.15}
          />
        </mesh>
        {/* Matrix-side O2 Catalytic Pocket (Heme a3 / CuB) */}
        <mesh position={[0.04, -0.82, 0.1]} castShadow>
          <sphereGeometry args={[0.48, 22, 22]} />
          <meshStandardMaterial
            color={getComplexColor('complex_iv', '#2878C8')}
            roughness={0.38}
            metalness={0.12}
          />
        </mesh>
        {/* Copper & Heme a3 active center beads */}
        <mesh position={[-0.12, 0.85, 0.36]}>
          <sphereGeometry args={[0.095, 12, 12]} />
          <meshStandardMaterial color="#C87A44" roughness={0.22} metalness={0.8} />
        </mesh>
        <mesh position={[0.06, -0.42, 0.46]}>
          <torusGeometry args={[0.14, 0.04, 10, 20]} />
          <meshStandardMaterial color="#B84A52" roughness={0.25} metalness={0.62} />
        </mesh>

        {isHighlighted('complex_iv') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.85, 0]}>
            <ringGeometry args={[1.0, 1.12, 40]} />
            <meshBasicMaterial
              color={metrics.blockedTarget === 'complex_iv' ? CORAL_BLOCKED : SCI_BLUE}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {showLabels && (
          <SceneLabel position={[0.05, 1.92, 0]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('complex_iv')}
              className={`pointer-events-auto px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                metrics.blockedTarget === 'complex_iv'
                  ? 'bg-[#DB6872] text-white border-[#C5535D]'
                  : selectedEntityId === 'complex_iv'
                    ? 'bg-[#14263D] text-white border-[#14263D]'
                    : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
              }`}
            >
              Complex IV
            </button>
          </SceneLabel>
        )}
      </group>

      {/* ============================================================
          OXYGEN TERMINAL ACCEPTOR ZONE (O2 + 4H+ + 4e- -> 2 H2O)
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.oxygen} {...makeInteractive('oxygen')}>
        {/* Diatomic O2 pair icon */}
        <mesh position={[-0.45, 0.08, 0]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial
            color={metrics.o2ReductionFlow > 0.05 ? '#D45764' : '#94A3B8'}
            roughness={0.32}
            metalness={0.12}
          />
        </mesh>
        <mesh position={[-0.22, 0.08, 0]}>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial
            color={metrics.o2ReductionFlow > 0.05 ? '#D45764' : '#94A3B8'}
            roughness={0.32}
            metalness={0.12}
          />
        </mesh>
        {/* H2O product molecule */}
        <group position={[0.48, -0.04, 0]}>
          <mesh>
            <sphereGeometry args={[0.15, 16, 16]} />
            <meshStandardMaterial color="#3895D3" roughness={0.28} metalness={0.1} />
          </mesh>
          <mesh position={[-0.14, 0.11, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.35} />
          </mesh>
          <mesh position={[0.14, 0.11, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.35} />
          </mesh>
        </group>

        {showLabels && (
          <SceneLabel position={[0, -0.52, 0.2]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('oxygen')}
              className={`pointer-events-auto px-2 py-0.5 text-[10px] font-mono font-medium whitespace-nowrap border cursor-pointer rounded-md ${
                selectedEntityId === 'oxygen'
                  ? 'bg-[#14263D] text-white border-[#14263D]'
                  : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
              }`}
            >
              ½O₂ + 2H⁺ → H₂O
            </button>
          </SceneLabel>
        )}
      </group>

      {/* ============================================================
          ATP SYNTHASE (Complex V — F0/F1 Rotary Molecular Turbine)
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.atp_synthase} {...makeInteractive('atp_synthase')}>
        {/* Stationary F0 a-subunit proton half-channel */}
        <mesh position={[0.68, 0.04, 0.04]} castShadow receiveShadow>
          <capsuleGeometry args={[0.26, 0.85, 10, 18]} />
          <meshPhysicalMaterial
            color={getComplexColor('atp_synthase', '#1B7B72')}
            roughness={0.42}
            metalness={0.1}
          />
        </mesh>

        {/* Peripheral Stator Arm (b / OSCP subunits holding F1 steady) */}
        <mesh geometry={statorCurveGeo} castShadow>
          <meshStandardMaterial
            color={getComplexColor('atp_synthase', '#5D8AA8')}
            roughness={0.38}
            metalness={0.22}
          />
        </mesh>

        {/* ROTATING ASSEMBLY: F0 c-ring (10 subunits) + central gamma/epsilon rotor stalk */}
        <group ref={atpRotorRef}>
          {cRingAngles.map((angle, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(angle) * 0.44, 0, Math.sin(angle) * 0.44]}
              castShadow
              receiveShadow
            >
              <cylinderGeometry args={[0.115, 0.115, 1.18, 12]} />
              <meshPhysicalMaterial
                color={
                  metrics.blockedTarget === 'atp_synthase'
                    ? CORAL_BLOCKED
                    : idx % 2 === 0
                      ? '#20A69A'
                      : '#2B8EBA'
                }
                roughness={0.34}
                metalness={0.12}
                clearcoat={0.2}
              />
            </mesh>
          ))}

          {/* Central asymmetric gamma/epsilon drive shaft */}
          <mesh position={[0, -0.95, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.24, 1.15, 16]} />
            <meshStandardMaterial color="#8BA6C1" roughness={0.28} metalness={0.45} />
          </mesh>
        </group>

        {/* Stationary F1 Catalytic Hexamer (3 alpha + 3 beta lobes) */}
        <group ref={f1CrownRef} position={[0, -1.92, 0]}>
          {f1Angles.map((angle, idx) => {
            const isBeta = idx % 2 === 0;
            return (
              <mesh
                key={idx}
                position={[Math.cos(angle) * 0.56, 0, Math.sin(angle) * 0.56]}
                scale={[0.85, 1.25, 0.85]}
                castShadow
                receiveShadow
              >
                <sphereGeometry args={[0.42, 20, 20]} />
                <meshPhysicalMaterial
                  color={
                    metrics.blockedTarget === 'atp_synthase'
                      ? isBeta
                        ? '#DB6872'
                        : '#C98A90'
                      : isBeta
                        ? '#2878C8'
                        : '#5FA8A0'
                  }
                  roughness={isBeta ? 0.32 : 0.44}
                  metalness={0.08}
                  clearcoat={0.22}
                />
              </mesh>
            );
          })}
          {/* OSCP cap under F1 */}
          <mesh position={[0, -0.56, 0]}>
            <cylinderGeometry args={[0.42, 0.28, 0.24, 20]} />
            <meshStandardMaterial color="#6D8CA8" roughness={0.4} metalness={0.18} />
          </mesh>
        </group>

        {isHighlighted('atp_synthase') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.85, 0]}>
            <ringGeometry args={[1.05, 1.17, 40]} />
            <meshBasicMaterial
              color={metrics.blockedTarget === 'atp_synthase' ? CORAL_BLOCKED : SCI_TEAL}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {showLabels && (
          <>
            <SceneLabel position={[0.1, 1.85, 0]} center>
              <button
                type="button"
                onClick={() => onSelectEntity('atp_synthase')}
                className={`pointer-events-auto px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                  metrics.blockedTarget === 'atp_synthase'
                    ? 'bg-[#DB6872] text-white border-[#C5535D]'
                    : selectedEntityId === 'atp_synthase'
                      ? 'bg-[#14263D] text-white border-[#14263D]'
                      : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
                }`}
              >
                ATP Synthase (F₀/F₁)
              </button>
            </SceneLabel>
            {!presentationMode && (
              <SceneLabel position={[0.05, -2.95, 0.2]} center>
                <div className="px-2 py-0.5 text-[10px] font-mono bg-white/95 text-[#14263D] border border-[#E2E8F0] rounded-md whitespace-nowrap pointer-events-none">
                  ADP + Pᵢ → ATP
                </div>
              </SceneLabel>
            )}
          </>
        )}
      </group>

      {/* ============================================================
          ADP / ATP TRANSLOCASE (ANT) — Target of Atractyloside
      ============================================================ */}
      <group position={COMPLEX_POSITIONS.ant} {...makeInteractive('ant')}>
        <mesh ref={antLeftLobeRef} position={[-0.24, 0, 0]} rotation={[0, 0, 0.08]} castShadow>
          <capsuleGeometry args={[0.26, 0.92, 10, 18]} />
          <meshPhysicalMaterial
            color={getComplexColor('ant', SLATE_PROTEIN)}
            roughness={0.38}
            metalness={0.12}
            clearcoat={0.18}
          />
        </mesh>
        <mesh ref={antRightLobeRef} position={[0.24, 0, 0]} rotation={[0, 0, -0.08]} castShadow>
          <capsuleGeometry args={[0.26, 0.92, 10, 18]} />
          <meshPhysicalMaterial
            color={getComplexColor('ant', '#3B6A94')}
            roughness={0.42}
            metalness={0.12}
            clearcoat={0.18}
          />
        </mesh>

        {isHighlighted('ant') && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.82, 0]}>
            <ringGeometry args={[0.72, 0.82, 32]} />
            <meshBasicMaterial
              color={metrics.blockedTarget === 'ant' ? CORAL_BLOCKED : SLATE_PROTEIN}
              side={THREE.DoubleSide}
            />
          </mesh>
        )}

        {showLabels && (
          <SceneLabel position={[0, 1.55, 0]} center>
            <button
              type="button"
              onClick={() => onSelectEntity('ant')}
              className={`pointer-events-auto px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap border cursor-pointer rounded-md ${
                metrics.blockedTarget === 'ant'
                  ? 'bg-[#DB6872] text-white border-[#C5535D]'
                  : selectedEntityId === 'ant'
                    ? 'bg-[#14263D] text-white border-[#14263D]'
                    : 'bg-white/95 text-[#14263D] border-[#CBD5E1]'
              }`}
            >
              ADP/ATP Translocase
            </button>
          </SceneLabel>
        )}
      </group>
    </group>
  );
}
