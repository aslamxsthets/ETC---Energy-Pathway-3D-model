import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { SceneLabel } from './LabelSystem';
import { COMPLEX_POSITIONS } from '../data/biochemistry';
import type { SimulationMetrics } from '../types/simulation';

interface ParticleFlowsProps {
  metrics: SimulationMetrics;
  isPlaying: boolean;
  speed: number;
  showLabels: boolean;
  presentationMode: boolean;
}

const _dummy = new THREE.Object3D();
const _pt = new THREE.Vector3();

const IMS_CLOUD_COUNT = 72;
const PUMP_PARTICLES_PER_SITE = 7;

export function ParticleFlows({
  metrics,
  isPlaying,
  speed,
  showLabels,
  presentationMode,
}: ParticleFlowsProps) {
  // Electron path curves (biochemically exact routing)
  const paths = useMemo(() => {
    // 1. NADH -> Complex I -> CoQ
    const ciPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8.8, -2.25, 0.45),
      new THREE.Vector3(-7.95, -1.75, 0.48),
      new THREE.Vector3(-7.75, -0.75, 0.45),
      new THREE.Vector3(-7.15, 0.02, 0.48),
      new THREE.Vector3(-6.15, 0.02, 0.42),
    ]);

    // 2. Succinate/FADH2 -> Complex II -> CoQ
    const ciiPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.85, -2.05, 0.6),
      new THREE.Vector3(-4.35, -1.05, 0.52),
      new THREE.Vector3(-4.15, -0.25, 0.46),
      new THREE.Vector3(-3.35, 0.0, 0.42),
    ]);

    // 3. CoQ -> Complex III
    const coqToIiiPath = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-6.1, 0.02, 0.42),
      new THREE.Vector3(-3.6, 0.02, 0.42),
      new THREE.Vector3(-1.8, 0.04, 0.45),
      new THREE.Vector3(-1.15, 0.25, 0.48),
    ]);

    // 4. Complex III -> Cytochrome c -> Complex IV -> O2
    const iiiToO2Path = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.05, 0.88, 0.45),
      new THREE.Vector3(0.7, 1.28, 0.46),
      new THREE.Vector3(2.38, 0.92, 0.45),
      new THREE.Vector3(2.55, 0.02, 0.48),
      new THREE.Vector3(2.55, -0.95, 0.52),
      new THREE.Vector3(2.55, -1.65, 0.52),
    ]);

    return {
      ciPath,
      ciiPath,
      coqToIiiPath,
      iiiToO2Path,
      ciTube: new THREE.TubeGeometry(ciPath, 36, 0.032, 8, false),
      ciiTube: new THREE.TubeGeometry(ciiPath, 28, 0.032, 8, false),
      coqTube: new THREE.TubeGeometry(coqToIiiPath, 36, 0.032, 8, false),
      iiiToO2Tube: new THREE.TubeGeometry(iiiToO2Path, 48, 0.032, 8, false),
    };
  }, []);

  useEffect(() => {
    return () => {
      paths.ciTube.dispose();
      paths.ciiTube.dispose();
      paths.coqTube.dispose();
      paths.iiiToO2Tube.dispose();
    };
  }, [paths]);

  // Precomputed IMS H+ cloud seed positions
  const imsSeeds = useMemo(() => {
    return Array.from({ length: IMS_CLOUD_COUNT }, (_, i) => {
      const frac = i / IMS_CLOUD_COUNT;
      return {
        x: -9.0 + frac * 18.8 + Math.sin(i * 4.3) * 0.45,
        y: 1.52 + ((i * 29) % 100) / 72,
        z: -1.35 + ((i * 53) % 100) / 36,
        phase: i * 0.61,
        threshold: (i * 37 % IMS_CLOUD_COUNT) / IMS_CLOUD_COUNT,
      };
    });
  }, []);

  // Instanced mesh refs
  const ciElectronsRef = useRef<THREE.InstancedMesh>(null);
  const ciiElectronsRef = useRef<THREE.InstancedMesh>(null);
  const coqElectronsRef = useRef<THREE.InstancedMesh>(null);
  const ivElectronsRef = useRef<THREE.InstancedMesh>(null);

  const pumpIRef = useRef<THREE.InstancedMesh>(null);
  const pumpIIIRef = useRef<THREE.InstancedMesh>(null);
  const pumpIVRef = useRef<THREE.InstancedMesh>(null);
  const imsCloudRef = useRef<THREE.InstancedMesh>(null);
  const atpProtonsRef = useRef<THREE.InstancedMesh>(null);
  const atpMoleculesRef = useRef<THREE.InstancedMesh>(null);
  const adpMoleculesRef = useRef<THREE.InstancedMesh>(null);

  // Independent phase accumulators so pausing/changing speed/blocking is completely smooth
  const phases = useRef({
    ci: 0,
    cii: 0,
    coq: 0,
    iv: 0,
    pumpI: 0,
    pumpIII: 0,
    pumpIV: 0,
    atp: 0,
    ant: 0,
    ambient: 0,
  });

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05) * (isPlaying ? speed : 0);
    const p = phases.current;
    p.ambient += dt;
    p.ci = (p.ci + dt * 0.48 * metrics.complexIFlow) % 1;
    p.cii = (p.cii + dt * 0.48 * metrics.complexIIFlow) % 1;
    p.coq = (p.coq + dt * 0.44 * metrics.coqToIIIFlow) % 1;
    p.iv = (p.iv + dt * 0.42 * metrics.iiiToIVFlow) % 1;
    p.pumpI = (p.pumpI + dt * 0.55 * metrics.pumpI) % 1;
    p.pumpIII = (p.pumpIII + dt * 0.55 * metrics.pumpIII) % 1;
    p.pumpIV = (p.pumpIV + dt * 0.55 * metrics.pumpIV) % 1;
    p.atp = (p.atp + dt * 0.52 * metrics.atpSynthaseFlow) % 1;
    p.ant = (p.ant + dt * 0.48 * metrics.antFlow) % 1;

    // Helper: update electrons along a curve
    const updateCurveParticles = (
      mesh: THREE.InstancedMesh | null,
      curve: THREE.CatmullRomCurve3,
      phaseVal: number,
      count: number,
      activeRate: number,
      stalledAt?: number,
    ) => {
      if (!mesh) return;
      for (let i = 0; i < count; i++) {
        let u = (phaseVal + i / count) % 1;
        if (activeRate <= 0.01 && stalledAt !== undefined) {
          // Queue visibly just upstream of blocked site
          u = Math.min(stalledAt, (i / count) * stalledAt);
        }
        curve.getPointAt(u, _pt);
        _dummy.position.copy(_pt);
        const visibleScale = activeRate <= 0.01 && stalledAt === undefined ? 0.001 : 0.092;
        _dummy.scale.setScalar(visibleScale);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updateCurveParticles(
      ciElectronsRef.current,
      paths.ciPath,
      p.ci,
      6,
      metrics.complexIFlow,
      metrics.blockedTarget === 'complex_i' ? 0.58 : undefined,
    );
    updateCurveParticles(
      ciiElectronsRef.current,
      paths.ciiPath,
      p.cii,
      5,
      metrics.complexIIFlow,
      metrics.blockedTarget === 'complex_ii' ? 0.42 : undefined,
    );
    updateCurveParticles(
      coqElectronsRef.current,
      paths.coqToIiiPath,
      p.coq,
      7,
      metrics.coqToIIIFlow,
      metrics.blockedTarget === 'complex_iii' ? 0.85 : undefined,
    );
    updateCurveParticles(
      ivElectronsRef.current,
      paths.iiiToO2Path,
      p.iv,
      8,
      metrics.iiiToIVFlow,
      metrics.blockedTarget === 'complex_iv' ? 0.62 : undefined,
    );

    // Helper: vertical proton pumping shaft (Matrix -> IMS)
    const updatePump = (
      mesh: THREE.InstancedMesh | null,
      baseX: number,
      phaseVal: number,
      rate: number,
    ) => {
      if (!mesh) return;
      for (let i = 0; i < PUMP_PARTICLES_PER_SITE; i++) {
        const u = (phaseVal + i / PUMP_PARTICLES_PER_SITE) % 1;
        const y = THREE.MathUtils.lerp(-1.55, 2.05, u);
        const wobbleX = Math.sin(u * Math.PI * 2 + i) * 0.09;
        _dummy.position.set(baseX + wobbleX, y, 0.58);
        const scale = rate > 0.02 ? 0.088 * Math.sin(u * Math.PI) * 0.35 + 0.068 : 0.001;
        _dummy.scale.setScalar(scale);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        mesh.setMatrixAt(i, _dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    };

    updatePump(pumpIRef.current, COMPLEX_POSITIONS.complex_i[0] + 0.12, p.pumpI, metrics.pumpI);
    updatePump(pumpIIIRef.current, COMPLEX_POSITIONS.complex_iii[0], p.pumpIII, metrics.pumpIII);
    updatePump(pumpIVRef.current, COMPLEX_POSITIONS.complex_iv[0], p.pumpIV, metrics.pumpIV);

    // IMS Proton Cloud density driven strictly by metrics.imsGradient
    if (imsCloudRef.current) {
      for (let i = 0; i < IMS_CLOUD_COUNT; i++) {
        const s = imsSeeds[i];
        const isActive = s.threshold <= metrics.imsGradient;
        const yBob = Math.sin(p.ambient * 1.6 + s.phase) * 0.14;
        const xDrift = Math.cos(p.ambient * 0.9 + s.phase) * 0.18;
        _dummy.position.set(s.x + xDrift, s.y + yBob, s.z);
        _dummy.scale.setScalar(isActive ? 0.082 : 0.001);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        imsCloudRef.current.setMatrixAt(i, _dummy.matrix);
      }
      imsCloudRef.current.instanceMatrix.needsUpdate = true;
    }

    // Protons descending through ATP Synthase F0 channel (IMS -> Matrix)
    if (atpProtonsRef.current) {
      const baseX = COMPLEX_POSITIONS.atp_synthase[0] + 0.52;
      for (let i = 0; i < 8; i++) {
        const u = (p.atp + i / 8) % 1;
        if (metrics.atpSynthaseFlow <= 0.02) {
          // Protons pile up above blocked F0 entry!
          _dummy.position.set(
            baseX + Math.sin(i * 1.4) * 0.28,
            1.02 + (i % 4) * 0.22,
            0.35 + Math.cos(i * 1.7) * 0.18,
          );
          _dummy.scale.setScalar(0.082);
        } else {
          const y = THREE.MathUtils.lerp(1.95, -1.55, u);
          const spiralAngle = u * Math.PI * 3;
          const rad = y > -0.6 && y < 0.6 ? 0.22 : 0.08;
          _dummy.position.set(
            baseX + Math.cos(spiralAngle) * rad,
            y,
            0.42 + Math.sin(spiralAngle) * rad * 0.6,
          );
          _dummy.scale.setScalar(0.085);
        }
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        atpProtonsRef.current.setMatrixAt(i, _dummy.matrix);
      }
      atpProtonsRef.current.instanceMatrix.needsUpdate = true;
    }

    // Newly synthesized ATP molecules traveling from F1 crown -> ANT -> IMS
    if (atpMoleculesRef.current) {
      for (let i = 0; i < 6; i++) {
        const u = (p.atp + i / 6) % 1;
        const active = metrics.atpSynthaseFlow > 0.05;
        if (!active) {
          _dummy.scale.setScalar(0.001);
        } else {
          let x: number;
          let y: number;
          if (u < 0.55 || metrics.antFlow <= 0.02) {
            // Emerge from F1 toward ANT in matrix
            const k = Math.min(u / 0.55, 1);
            x = THREE.MathUtils.lerp(6.45, 9.25, k);
            y = -2.25 + Math.sin(k * Math.PI) * 0.25 + (k > 0.7 ? (k - 0.7) * 2.5 : 0);
          } else {
            // Export upward through ANT into IMS
            const k = (u - 0.55) / 0.45;
            x = 9.4 + Math.sin(k * Math.PI) * 0.15;
            y = THREE.MathUtils.lerp(-1.1, 1.85, k);
          }
          _dummy.position.set(x, y, 0.55);
          _dummy.scale.setScalar(0.145);
          _dummy.rotation.set(p.ambient * 1.4 + i, p.ambient * 0.9, 0);
        }
        _dummy.updateMatrix();
        atpMoleculesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      atpMoleculesRef.current.instanceMatrix.needsUpdate = true;
    }

    // ADP import through ANT (IMS -> Matrix -> F1)
    if (adpMoleculesRef.current) {
      for (let i = 0; i < 5; i++) {
        const u = (p.ant + i / 5) % 1;
        if (metrics.antFlow <= 0.02) {
          // ADP queues on IMS side of blocked ANT when Atractyloside binds
          _dummy.position.set(9.4 + Math.sin(i * 1.9) * 0.35, 1.15 + (i % 3) * 0.24, 0.5);
          _dummy.scale.setScalar(metrics.blockedTarget === 'ant' ? 0.115 : 0.001);
        } else {
          let x: number;
          let y: number;
          if (u < 0.48) {
            const k = u / 0.48;
            x = 9.4;
            y = THREE.MathUtils.lerp(1.85, -1.35, k);
          } else {
            const k = (u - 0.48) / 0.52;
            x = THREE.MathUtils.lerp(9.3, 6.6, k);
            y = THREE.MathUtils.lerp(-1.45, -2.05, k);
          }
          _dummy.position.set(x, y, -0.45);
          _dummy.scale.setScalar(0.11);
        }
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        adpMoleculesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      adpMoleculesRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Electron Pathway Guide Rails */}
      <mesh geometry={paths.ciTube}>
        <meshBasicMaterial
          color={metrics.complexIFlow > 0.05 ? '#D49A3A' : '#CBD5E1'}
          transparent
          opacity={metrics.complexIFlow > 0.05 ? 0.65 : 0.35}
        />
      </mesh>
      <mesh geometry={paths.ciiTube}>
        <meshBasicMaterial
          color={metrics.complexIIFlow > 0.05 ? '#D49A3A' : '#CBD5E1'}
          transparent
          opacity={metrics.complexIIFlow > 0.05 ? 0.65 : 0.35}
        />
      </mesh>
      <mesh geometry={paths.coqTube}>
        <meshBasicMaterial
          color={metrics.coqToIIIFlow > 0.05 ? '#D49A3A' : '#CBD5E1'}
          transparent
          opacity={metrics.coqToIIIFlow > 0.05 ? 0.65 : 0.35}
        />
      </mesh>
      <mesh geometry={paths.iiiToO2Tube}>
        <meshBasicMaterial
          color={metrics.iiiToIVFlow > 0.05 ? '#D49A3A' : '#CBD5E1'}
          transparent
          opacity={metrics.iiiToIVFlow > 0.05 ? 0.65 : 0.35}
        />
      </mesh>

      {/* Directional Arrow Cones along Electron Pathway */}
      <mesh position={[-6.4, 0.02, 0.44]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.1, 0.24, 12]} />
        <meshBasicMaterial color={metrics.complexIFlow > 0.05 ? '#C48420' : '#94A3B8'} />
      </mesh>
      <mesh position={[-3.5, -0.02, 0.44]} rotation={[0, 0, -Math.PI / 2.2]}>
        <coneGeometry args={[0.1, 0.24, 12]} />
        <meshBasicMaterial color={metrics.complexIIFlow > 0.05 ? '#C48420' : '#94A3B8'} />
      </mesh>
      <mesh position={[-2.4, 0.04, 0.44]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.1, 0.24, 12]} />
        <meshBasicMaterial color={metrics.coqToIIIFlow > 0.05 ? '#C48420' : '#94A3B8'} />
      </mesh>
      <mesh position={[0.7, 1.28, 0.46]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.1, 0.24, 12]} />
        <meshBasicMaterial color={metrics.iiiToIVFlow > 0.05 ? '#C48420' : '#94A3B8'} />
      </mesh>

      {/* Upward Proton-Pumping Directional Arrows ONLY at Complexes I, III, and IV */}
      {[
        { x: COMPLEX_POSITIONS.complex_i[0] + 0.12, rate: metrics.pumpI, stoichiometry: '4 H⁺' },
        { x: COMPLEX_POSITIONS.complex_iii[0], rate: metrics.pumpIII, stoichiometry: '4 H⁺' },
        { x: COMPLEX_POSITIONS.complex_iv[0], rate: metrics.pumpIV, stoichiometry: '2 H⁺' },
      ].map((pump, idx) => (
        <group key={idx} position={[pump.x, 0, 0.62]}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 2.8, 8]} />
            <meshBasicMaterial
              color={pump.rate > 0.05 ? '#20A69A' : '#CBD5E1'}
              transparent
              opacity={pump.rate > 0.05 ? 0.5 : 0.25}
            />
          </mesh>
          <mesh position={[0, 1.72, 0]}>
            <coneGeometry args={[0.11, 0.26, 12]} />
            <meshBasicMaterial color={pump.rate > 0.05 ? '#20A69A' : '#94A3B8'} />
          </mesh>
          {showLabels && !presentationMode && (
            <SceneLabel position={[0.42, 1.38, 0.1]} center>
              <span className="text-[9px] font-mono font-semibold text-[#157A70] bg-white/90 px-1 py-0.2 rounded border border-[#E2E8F0] whitespace-nowrap pointer-events-none">
                {pump.stoichiometry} ↑
              </span>
            </SceneLabel>
          )}
        </group>
      ))}

      {/* Downward Proton Reentry Arrow at ATP Synthase F0 */}
      <group position={[COMPLEX_POSITIONS.atp_synthase[0] + 0.52, 0, 0.62]}>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 2.4, 8]} />
          <meshBasicMaterial
            color={metrics.atpSynthaseFlow > 0.05 ? '#20A69A' : '#DB6872'}
            transparent
            opacity={0.55}
          />
        </mesh>
        <mesh position={[0, -1.15, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.11, 0.26, 12]} />
          <meshBasicMaterial color={metrics.atpSynthaseFlow > 0.05 ? '#20A69A' : '#DB6872'} />
        </mesh>
      </group>

      {/* Instanced Electron Particles (Golden-Amber Spheres) */}
      <instancedMesh ref={ciElectronsRef} args={[undefined, undefined, 6]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#E59A24" roughness={0.22} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={ciiElectronsRef} args={[undefined, undefined, 5]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#E59A24" roughness={0.22} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={coqElectronsRef} args={[undefined, undefined, 7]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#E59A24" roughness={0.22} metalness={0.55} />
      </instancedMesh>
      <instancedMesh ref={ivElectronsRef} args={[undefined, undefined, 8]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#E59A24" roughness={0.22} metalness={0.55} />
      </instancedMesh>

      {/* Instanced Pumped Protons at I, III, IV */}
      <instancedMesh ref={pumpIRef} args={[undefined, undefined, PUMP_PARTICLES_PER_SITE]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#20A69A" roughness={0.28} metalness={0.12} />
      </instancedMesh>
      <instancedMesh ref={pumpIIIRef} args={[undefined, undefined, PUMP_PARTICLES_PER_SITE]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#20A69A" roughness={0.28} metalness={0.12} />
      </instancedMesh>
      <instancedMesh ref={pumpIVRef} args={[undefined, undefined, PUMP_PARTICLES_PER_SITE]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#20A69A" roughness={0.28} metalness={0.12} />
      </instancedMesh>

      {/* IMS Proton Accumulation Field */}
      <instancedMesh ref={imsCloudRef} args={[undefined, undefined, IMS_CLOUD_COUNT]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial color="#24B5A8" roughness={0.32} metalness={0.08} />
      </instancedMesh>

      {/* Protons Returning through ATP Synthase */}
      <instancedMesh ref={atpProtonsRef} args={[undefined, undefined, 8]} frustumCulled={false}>
        <sphereGeometry args={[1, 12, 12]} />
        <meshStandardMaterial color="#1D978C" roughness={0.28} metalness={0.12} />
      </instancedMesh>

      {/* Synthesized ATP Molecules (Faceted Golden Octahedra) */}
      <instancedMesh ref={atpMoleculesRef} args={[undefined, undefined, 6]} frustumCulled={false}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#D98A1C" roughness={0.26} metalness={0.38} />
      </instancedMesh>

      {/* Imported ADP Substrates (Cool Slate-Blue Spheres) */}
      <instancedMesh ref={adpMoleculesRef} args={[undefined, undefined, 5]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#4A82B8" roughness={0.35} metalness={0.18} />
      </instancedMesh>

      {/* Clean Biochemical Donor Labels */}
      {showLabels && !presentationMode && (
        <>
          <SceneLabel position={[-8.6, -2.55, 0.45]} center>
            <div className="px-2 py-0.5 text-[10px] font-mono bg-white/95 text-[#14263D] border border-[#E2E8F0] rounded-md whitespace-nowrap pointer-events-none">
              NADH → NAD⁺ + H⁺
            </div>
          </SceneLabel>
          <SceneLabel position={[-4.75, -2.4, 0.55]} center>
            <div className="px-2 py-0.5 text-[10px] font-mono bg-white/95 text-[#14263D] border border-[#E2E8F0] rounded-md whitespace-nowrap pointer-events-none">
              Succinate (FADH₂) → Fumarate
            </div>
          </SceneLabel>
        </>
      )}
    </group>
  );
}
