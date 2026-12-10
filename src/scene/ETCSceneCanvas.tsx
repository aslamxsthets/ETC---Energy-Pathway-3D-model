import { Component, type ErrorInfo, type ReactNode, Suspense, useMemo, useState } from 'react';
import * as THREE from 'three';
import { Canvas } from '@react-three/fiber';
import { SceneEnvironment } from './SceneEnvironment';
import { AnimalCellModel } from './AnimalCellModel';
import { MitochondrionModel } from './MitochondrionModel';
import { MembraneBilayer } from './MembraneBilayer';
import { ETCComplexes } from './ETCComplexes';
import { ParticleFlows } from './ParticleFlows';
import { ExperimentOverlays } from './ExperimentOverlays';
import { SceneLabelContext, SceneLabelOverlay, SceneLabelStore } from './LabelSystem';
import { isSoftwareWebGL } from '../utils/simulationEngine';
import type {
  CameraPreset,
  CellIntroPhase,
  EntityId,
  ExperimentMode,
  InhibitorId,
  MitoZoomPhase,
  SimulationMetrics,
  UncouplerId,
  ViewMode,
} from '../types/simulation';

interface ETCSceneCanvasProps {
  viewMode: ViewMode;
  experimentMode: ExperimentMode;
  activeInhibitorId: InhibitorId | null;
  activeUncouplerId: UncouplerId | null;
  selectedEntityId: EntityId | null;
  onSelectEntity: (id: EntityId) => void;
  onZoomToMitochondrion: () => void;
  onEnterETC: () => void;
  introPhase: CellIntroPhase;
  mitoZoomPhase: MitoZoomPhase;
  metrics: SimulationMetrics;
  cameraPreset: CameraPreset;
  cameraTransitionKey: number;
  isPlaying: boolean;
  speed: number;
  showLabels: boolean;
  presentationMode: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'Unable to initialize 3D WebGL viewport.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('3D Scene Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-[#F8FAFC] p-8">
          <div className="max-w-md bg-white border border-[#E2E8F0] rounded-lg p-6 text-center">
            <h2 className="text-base font-semibold text-[#14263D] mb-2">
              3D WebGL Viewport Unavailable
            </h2>
            <p className="text-sm text-[#475569] mb-4">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 text-xs font-medium bg-[#2878C8] text-white rounded-md hover:bg-[#1E62A8] cursor-pointer"
            >
              Retry 3D Renderer
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export function ETCSceneCanvas({
  viewMode,
  experimentMode,
  activeInhibitorId,
  activeUncouplerId,
  selectedEntityId,
  onSelectEntity,
  onZoomToMitochondrion,
  onEnterETC,
  introPhase,
  mitoZoomPhase,
  metrics,
  cameraPreset,
  cameraTransitionKey,
  isPlaying,
  speed,
  showLabels,
  presentationMode,
}: ETCSceneCanvasProps) {
  const [contextLost, setContextLost] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const softwareGl = useMemo(() => isSoftwareWebGL(), []);
  const labelStore = useMemo(() => new SceneLabelStore(), []);

  const isCompactViewport =
    typeof window !== 'undefined' ? window.innerWidth < 768 : false;

  return (
    <SceneErrorBoundary>
      <div className="relative w-full h-full bg-[#DCEBF6] touch-none select-none">
        {!canvasReady && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#DCEBF6] text-[#0F243C]">
            <div className="w-8 h-8 border-2 border-[#BBD4E8] border-t-[#1D70C4] rounded-full animate-spin mb-3" />
            <p className="text-sm font-medium text-[#14263D]">
              Initializing 3D Mitochondrial Simulation
            </p>
            <p className="text-xs text-[#64748B] mt-1">
              Preparing inner membrane complexes and proton transport pathways
            </p>
          </div>
        )}

        {contextLost && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#F8FAFC]/95 p-6">
            <div className="max-w-sm bg-white border border-[#E2E8F0] rounded-lg p-5 text-center">
              <p className="text-sm font-semibold text-[#14263D] mb-1">WebGL Context Paused</p>
              <p className="text-xs text-[#475569]">
                Your browser paused graphics hardware acceleration. Reload or restore the tab to resume the 3D simulation.
              </p>
            </div>
          </div>
        )}

        <Canvas
          shadows={!softwareGl}
          dpr={softwareGl ? 1 : isCompactViewport ? [1, 1.5] : [1, 2]}
          camera={{ position: [0.8, 6.2, 15.8], fov: 40, near: 0.1, far: 120 }}
          gl={{
            antialias: !softwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
          onCreated={() => setCanvasReady(true)}
        >
          <Suspense fallback={null}>
            <SceneLabelContext.Provider value={labelStore}>
              <SceneEnvironment
                cameraPreset={cameraPreset}
                cameraTransitionKey={cameraTransitionKey}
                isSoftwareGl={softwareGl}
                onContextLost={setContextLost}
                controlsEnabled={introPhase === 'idle' && mitoZoomPhase === 'idle'}
                dampingSpeed={
                  introPhase === 'zooming-to-mito' || mitoZoomPhase === 'diving-to-cristae'
                    ? 3.2
                    : 5.2
                }
              />

              {viewMode === 'cell' ? (
                <AnimalCellModel
                  selectedEntityId={selectedEntityId}
                  onSelectEntity={onSelectEntity}
                  onZoomToMitochondrion={onZoomToMitochondrion}
                  showLabels={showLabels}
                  isPlaying={isPlaying}
                  speed={speed}
                  introPhase={introPhase}
                />
              ) : viewMode === 'organelle' ? (
                <MitochondrionModel
                  selectedEntityId={selectedEntityId}
                  onSelectEntity={onSelectEntity}
                  onEnterETC={onEnterETC}
                  showLabels={showLabels}
                  isPlaying={isPlaying}
                  speed={speed}
                  presentationMode={presentationMode}
                  mitoZoomPhase={mitoZoomPhase}
                />
              ) : (
                <group>
                  <MembraneBilayer
                    metrics={metrics}
                    showLabels={showLabels}
                    isPlaying={isPlaying}
                    speed={speed}
                    hasUCP1Channel={
                      experimentMode === 'uncoupler' && activeUncouplerId === 'thermogenin'
                    }
                  />
                  <ETCComplexes
                    metrics={metrics}
                    selectedEntityId={selectedEntityId}
                    onSelectEntity={onSelectEntity}
                    showLabels={showLabels}
                    isPlaying={isPlaying}
                    speed={speed}
                    presentationMode={presentationMode}
                  />
                  <ParticleFlows
                    metrics={metrics}
                    isPlaying={isPlaying}
                    speed={speed}
                    showLabels={showLabels}
                    presentationMode={presentationMode}
                  />
                  <ExperimentOverlays
                    experimentMode={experimentMode}
                    activeInhibitorId={activeInhibitorId}
                    activeUncouplerId={activeUncouplerId}
                    isPlaying={isPlaying}
                    speed={speed}
                    showLabels={showLabels}
                  />
                </group>
              )}
            </SceneLabelContext.Provider>
          </Suspense>
        </Canvas>
        <SceneLabelOverlay store={labelStore} />
      </div>
    </SceneErrorBoundary>
  );
}
