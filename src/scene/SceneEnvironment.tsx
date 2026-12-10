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
const _moteColor = new THREE.Color();

const AMBIENT_MOTE_COUNT = 96;

/**
 * Creates a cool, harmonious GLSL Bio-Optical Studio Dome shader matching the
 * Arctic Bio-Slate, Cerulean Cobalt, and Bio-Teal scientific color palette.
 * Features gentle drifting optical caustics and soft atmospheric horizon depth.
 */
function createBioStudioDomeMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color('#D3E6F6') },
      uUpperMid: { value: new THREE.Color('#E8F3FA') },
      uHorizon: { value: new THREE.Color('#D5ECEC') },
      uNadir: { value: new THREE.Color('#B8CFE4') },
      uCausticTeal: { value: new THREE.Color('#7BD1CB') },
      uCausticBlue: { value: new THREE.Color('#8ABAE8') },
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uUpperMid;
      uniform vec3 uHorizon;
      uniform vec3 uNadir;
      uniform vec3 uCausticTeal;
      uniform vec3 uCausticBlue;
      varying vec3 vDir;

      void main() {
        float h = vDir.y; // -1 (nadir) to +1 (zenith)

        // Smooth vertical Arctic-Cerulean to Bio-Teal studio gradient
        vec3 col = mix(uNadir, uHorizon, smoothstep(-0.78, -0.05, h));
        col = mix(col, uUpperMid, smoothstep(-0.08, 0.34, h));
        col = mix(col, uZenith, smoothstep(0.32, 0.92, h));

        // Soft drifting optical-microscopy light caustic ribbons across the studio dome
        float az = atan(vDir.z, vDir.x);
        float wave1 = sin(az * 2.0 + h * 3.8 - uTime * 0.16) * cos(az * 3.0 - h * 2.4 + uTime * 0.12);
        float wave2 = sin(az * 4.0 - h * 5.2 + uTime * 0.21) * 0.5 + 0.5;
        float horizonBand = exp(-pow((h - 0.08) * 2.4, 2.0));
        float upperBand = exp(-pow((h - 0.42) * 2.2, 2.0));

        float tealAura = smoothstep(-0.2, 0.85, wave1) * horizonBand * 0.22;
        float blueAura = wave2 * upperBand * 0.16;

        col = mix(col, uCausticTeal, tealAura);
        col = mix(col, uCausticBlue, blueAura);

        // Soft luminous zenith studio softbox bloom
        float softbox = smoothstep(0.52, 0.98, h) * 0.16;
        col = mix(col, vec3(0.97, 0.99, 1.0), softbox);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

export function SceneEnvironment({
  cameraPreset,
  cameraTransitionKey,
  isSoftwareGl,
  onContextLost,
  controlsEnabled = true,
  dampingSpeed = 5.2,
}: SceneEnvironmentProps) {
  const { gl, scene, camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const motesRef = useRef<THREE.InstancedMesh | null>(null);
  const isTransitioningRef = useRef<boolean>(false);
  const presetRef = useRef<CameraPreset>(cameraPreset);

  const domeMaterial = useMemo(() => createBioStudioDomeMaterial(), []);

  useEffect(() => {
    return () => {
      domeMaterial.dispose();
    };
  }, [domeMaterial]);

  // Subtle hydrated extracellular/cytoplasmic micro-vesicle motes drifting in deep background
  const moteSeeds = useMemo(() => {
    return Array.from({ length: AMBIENT_MOTE_COUNT }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / AMBIENT_MOTE_COUNT);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const dist = 16.5 + (i % 7) * 2.5;
      return {
        x: Math.sin(phi) * Math.cos(theta) * dist,
        y: Math.cos(phi) * dist * 0.68,
        z: Math.sin(phi) * Math.sin(theta) * dist,
        scale: 0.055 + (i % 5) * 0.036,
        phase: i * 0.43,
        tintHex: i % 3 === 0 ? '#2CA89D' : i % 3 === 1 ? '#478FD4' : '#7DBBE8',
      };
    });
  }, []);

  // Apply harmonious cerulean & bio-teal per-instance tinting to ambient depth motes
  useEffect(() => {
    if (!motesRef.current) return;
    moteSeeds.forEach((m, i) => {
      _moteColor.set(m.tintHex);
      motesRef.current!.setColorAt(i, _moteColor);
    });
    if (motesRef.current.instanceColor) {
      motesRef.current.instanceColor.needsUpdate = true;
    }
  }, [moteSeeds]);

  // Set up procedural RoomEnvironment for realistic wet-membrane specular reflections
  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.background = new THREE.Color('#DCEBF6');
    scene.fog = new THREE.FogExp2('#DCEBF6', 0.0135);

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

  // Dynamically widen FOV on portrait mobile/tablet viewports so the full 3D cell,
  // mitochondrion, and horizontal ETC membrane stay framed without side clipping.
  useEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const aspect = size.width / Math.max(1, size.height);
    let targetFov = 40;
    if (aspect < 0.72) {
      targetFov = 64;
    } else if (aspect < 1.15) {
      const t = (1.15 - aspect) / (1.15 - 0.72);
      targetFov = 40 + t * 24;
    }
    if (Math.abs(camera.fov - targetFov) > 0.25) {
      camera.fov = targetFov;
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);

  // Trigger smooth camera glide whenever preset or transition key changes
  useEffect(() => {
    presetRef.current = cameraPreset;
    isTransitioningRef.current = true;
  }, [cameraPreset, cameraTransitionKey]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.getElapsedTime();

    domeMaterial.uniforms.uTime.value = t;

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
      {/* Animated Arctic-Cerulean & Bio-Teal Optical Microscopy Studio Dome */}
      <mesh scale={[-62, 62, 62]} material={domeMaterial} renderOrder={-10}>
        <sphereGeometry args={[1, 40, 28]} />
      </mesh>

      {/* Subtle Optical-Microscopy Calibration Depth Halo far beneath the specimen */}
      <group position={[0, -5.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh renderOrder={-5}>
          <ringGeometry args={[8.4, 8.54, 96]} />
          <meshBasicMaterial color="#6BA9D8" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        <mesh renderOrder={-5}>
          <ringGeometry args={[12.8, 12.92, 96]} />
          <meshBasicMaterial color="#3AAFA4" transparent opacity={0.16} depthWrite={false} />
        </mesh>
      </group>

      {/* Harmonized Bio-Teal & Cerulean Ambient Depth Motes */}
      <instancedMesh
        ref={motesRef}
        args={[undefined, undefined, moteSeeds.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial transparent opacity={0.32} depthWrite={false} />
      </instancedMesh>

      {/* Calibrated 3-point warm-key / cool-bio-teal rim lighting rig */}
      <hemisphereLight args={['#EFF8FF', '#B7CFE3', 0.96]} />
      <directionalLight
        position={[11, 15, 11]}
        intensity={1.68}
        color="#FFFDF7"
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
      <directionalLight position={[-12, 8, -11]} intensity={0.82} color="#B8DCF8" />
      <directionalLight position={[2, -10, 8]} intensity={0.55} color="#BDEEE8" />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={controlsEnabled}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.07}
        enablePan={true}
        enableZoom={true}
        rotateSpeed={size.width < 768 ? 0.8 : 1.0}
        zoomSpeed={size.width < 768 ? 0.9 : 1.0}
        panSpeed={size.width < 768 ? 0.75 : 1.0}
        minDistance={2.2}
        maxDistance={size.width < 768 ? 38 : 30}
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
