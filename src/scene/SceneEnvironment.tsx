import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { CameraPreset } from '../types/simulation';

interface SceneEnvironmentProps {
  cameraPreset: CameraPreset;
  cameraTransitionKey: number;
  isSoftwareGl: boolean;
  onContextLost: (lost: boolean) => void;
  controlsEnabled?: boolean;
  dampingSpeed?: number;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const AMBIENT_MOTE_COUNT = 85;

/**
 * Generates a realistic optical-microscopy studio dome gradient texture
 * (warm ivory zenith -> soft hydrated clinical horizon -> subtle slate-blue nadir).
 */
function createMicroscopyDomeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#F5F8FC');
  grad.addColorStop(0.38, '#EDF3F9');
  grad.addColorStop(0.62, '#E2ECF5');
  grad.addColorStop(0.85, '#D5E2EE');
  grad.addColorStop(1.0, '#CBD9E8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle out-of-focus optical depth bokeh spots evoking hydrated physiological medium
  for (let i = 0; i < 28; i++) {
    const x = ((Math.sin(i * 41.3) * 0.5 + 0.5) * 512);
    const y = ((Math.cos(i * 19.7) * 0.5 + 0.5) * 512);
    const r = 24 + (i % 5) * 18;
    const radial = ctx.createRadialGradient(x, y, 2, x, y, r);
    radial.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(186,216,238,0.16)');
    radial.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function SceneEnvironment({
  cameraPreset,
  cameraTransitionKey,
  isSoftwareGl,
  onContextLost,
  controlsEnabled = true,
  dampingSpeed = 5.2,
}: SceneEnvironmentProps) {
  const { gl, scene, camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const motesRef = useRef<THREE.InstancedMesh | null>(null);
  const isTransitioningRef = useRef<boolean>(false);
  const presetRef = useRef<CameraPreset>(cameraPreset);

  const domeTexture = useMemo(() => createMicroscopyDomeTexture(), []);

  useEffect(() => {
    return () => {
      domeTexture.dispose();
    };
  }, [domeTexture]);

  // Subtle hydrated extracellular/cytoplasmic micro-vesicle motes drifting in deep background
  const moteSeeds = useMemo(() => {
    return Array.from({ length: AMBIENT_MOTE_COUNT }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / AMBIENT_MOTE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dist = 16 + (i % 7) * 2.6;
      return {
        x: Math.sin(phi) * Math.cos(theta) * dist,
        y: Math.cos(phi) * dist * 0.68,
        z: Math.sin(phi) * Math.sin(theta) * dist,
        scale: 0.06 + (i % 5) * 0.038,
        phase: i * 0.43,
      };
    });
  }, []);

  // Set up procedural RoomEnvironment for realistic wet-membrane specular reflections
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.background = new THREE.Color('#ECF2F8');
    scene.fog = new THREE.FogExp2('#E8F0F8', 0.0155);

    return () => {
      scene.environment = null;
      envRT.dispose();
      pmremGenerator.dispose();
    };
  }, [gl, scene]);

  // Listen for WebGL context loss / restoration
  useEffect(() => {
    const dom = gl.domElement;
    const handleLost = (e: Event) => {
      e.preventDefault();
      onContextLost(true);
    };
    const handleRestored = () => {
      onContextLost(false);
    };
    dom.addEventListener('webglcontextlost', handleLost);
    dom.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      dom.removeEventListener('webglcontextlost', handleLost);
      dom.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, [gl, onContextLost]);

  // Trigger smooth camera glide whenever preset or transition key changes
  useEffect(() => {
    presetRef.current = cameraPreset;
    isTransitioningRef.current = true;
  }, [cameraPreset, cameraTransitionKey]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    // Gentle optical depth drift of distant hydrated micro-vesicle motes
    if (motesRef.current) {
      for (let i = 0; i < moteSeeds.length; i++) {
        const m = moteSeeds[i];
        _dummy.position.set(
          m.x + Math.sin(t * 0.22 + m.phase) * 0.45,
          m.y + Math.cos(t * 0.18 + m.phase) * 0.35,
          m.z,
        );
        _dummy.scale.setScalar(m.scale);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        motesRef.current.setMatrixAt(i, _dummy.matrix);
      }
      motesRef.current.instanceMatrix.needsUpdate = true;
    }

    const controls = controlsRef.current;
    if (!controls) return;

    if (isTransitioningRef.current) {
      const { position, target } = presetRef.current;
      _targetPos.set(position[0], position[1], position[2]);
      _targetLook.set(target[0], target[1], target[2]);

      const lambda = dampingSpeed;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, lambda, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, lambda, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, lambda, delta);

      controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLook.x, lambda, delta);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLook.y, lambda, delta);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLook.z, lambda, delta);

      controls.update();

      if (
        camera.position.distanceTo(_targetPos) < 0.04 &&
        controls.target.distanceTo(_targetLook) < 0.04
      ) {
        camera.position.copy(_targetPos);
        controls.target.copy(_targetLook);
        controls.update();
        isTransitioningRef.current = false;
      }
    }
  });

  return (
    <>
      {/* Realistic optical-microscopy studio dome backdrop */}
      <mesh scale={[-58, 58, 58]} renderOrder={-10}>
        <sphereGeometry args={[1, 32, 24]} />
        <meshBasicMaterial map={domeTexture} side={THREE.BackSide} depthWrite={false} fog={false} />
      </mesh>

      {/* Subtle distant floating physiological medium motes for spatial depth */}
      <instancedMesh ref={motesRef} args={[undefined, undefined, moteSeeds.length]} frustumCulled={false}>
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color="#9BBBD6" transparent opacity={0.28} depthWrite={false} />
      </instancedMesh>

      {/* Calibrated 3-point warm-key / cool-fill biological visualization lighting rig */}
      <hemisphereLight args={['#F2F7FC', '#C5D4E4', 0.92]} />
      <directionalLight
        position={[11, 15, 11]}
        intensity={1.65}
        color="#FFFBF2"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={44}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={11}
        shadow-camera-bottom={-11}
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-12, 7, -11]} intensity={0.78} color="#C7E0FA" />
      <directionalLight position={[2, -10, 8]} intensity={0.48} color="#DCF3EE" />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={controlsEnabled}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.07}
        enablePan={true}
        enableZoom={true}
        minDistance={2.2}
        maxDistance={30}
        maxPolarAngle={Math.PI * 0.88}
        minPolarAngle={0.14}
        onStart={() => {
          if (controlsEnabled) {
            isTransitioningRef.current = false;
          }
        }}
      />
    </>
  );
}
