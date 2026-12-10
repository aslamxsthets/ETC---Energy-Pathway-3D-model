import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_CELL_CAMERA,
  DEFAULT_ETC_CAMERA,
  DEFAULT_ORGANELLE_CAMERA,
  ENTITY_CATALOG,
  GUIDED_STAGES,
  HERO_MITO_ZOOM_CAMERA,
  INHIBITORS,
  MITO_CRISTAE_DIVE_CAMERA,
  UNCOUPLERS,
} from './data/biochemistry';
import { computeSimulationMetrics } from './utils/simulationEngine';
import { ETCSceneCanvas } from './scene/ETCSceneCanvas';
import { TopBar } from './components/TopBar';
import { QualitativeIndicators } from './components/QualitativeIndicators';
import { BottomControlDock } from './components/BottomControlDock';
import { LearningSidebar } from './components/LearningSidebar';
import { PresentationOverlay } from './components/PresentationOverlay';
import { OrganellePopup } from './components/OrganellePopup';
import { NeonEnergyCursor } from './components/NeonEnergyCursor';
import type {
  CameraPreset,
  CellIntroPhase,
  EntityId,
  ExperimentMode,
  InhibitorId,
  MitoZoomPhase,
  UncouplerId,
  ViewMode,
} from './types/simulation';

export default function App() {
  // Start with the Animal Cell -> Mitochondrion intro zoom-in sequence
  const [viewMode, setViewMode] = useState<ViewMode>('cell');
  const [introPhase, setIntroPhase] = useState<CellIntroPhase>('showing-cell');
  const [mitoZoomPhase, setMitoZoomPhase] = useState<MitoZoomPhase>('idle');
  const [experimentMode, setExperimentMode] = useState<ExperimentMode>('normal');
  const [activeInhibitorId, setActiveInhibitorId] = useState<InhibitorId | null>(null);
  const [activeUncouplerId, setActiveUncouplerId] = useState<UncouplerId | null>(null);
  const [selectedEntityId, setSelectedEntityId] = useState<EntityId | null>('cell_mitochondrion');
  const [popupEntityId, setPopupEntityId] = useState<EntityId | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1.0);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [guidedMode, setGuidedMode] = useState<boolean>(false);
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [stageIndex, setStageIndex] = useState<number>(0);

  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(DEFAULT_CELL_CAMERA);
  const [cameraTransitionKey, setCameraTransitionKey] = useState<number>(0);

  const timersRef = useRef<number[]>([]);

  const clearScheduledTransitions = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const focusCamera = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setCameraTransitionKey((k) => k + 1);
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTransitions();
    };
  }, [clearScheduledTransitions]);

  /**
   * Plays the cinematic Animal Cell -> Hero Mitochondrion intro zoom-in animation,
   * showcasing the full eukaryotic animal cell first, then smoothly zooming into the
   * mitochondrion and handing full interactive exploration to the user.
   */
  const playCellToMitoIntro = useCallback(() => {
    clearScheduledTransitions();
    setGuidedMode(false);
    setPresentationMode(false);
    setMitoZoomPhase('idle');
    setPopupEntityId(null);
    setViewMode('cell');
    setSelectedEntityId('cell_mitochondrion');
    setIntroPhase('showing-cell');
    focusCamera(DEFAULT_CELL_CAMERA);

    // Phase 2: Dive smoothly into the hero mitochondrion inside the animal cell
    scheduleTimeout(() => {
      setIntroPhase('zooming-to-mito');
      focusCamera(HERO_MITO_ZOOM_CAMERA);
    }, 1750);

    // Phase 3: Arrive seamlessly inside the interactive 3D mitochondrion cutaway
    scheduleTimeout(() => {
      setViewMode('organelle');
      setSelectedEntityId('inner_membrane');
      setIntroPhase('idle');
      focusCamera(DEFAULT_ORGANELLE_CAMERA);
    }, 3050);
  }, [clearScheduledTransitions, focusCamera, scheduleTimeout]);

  // Run the intro zoom-in from Animal Cell once on initial load
  useEffect(() => {
    playCellToMitoIntro();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Direct smooth dive from interactive Animal Cell into the cutaway Mitochondrion
  const handleZoomToMitochondrion = useCallback(() => {
    clearScheduledTransitions();
    setMitoZoomPhase('idle');
    setPopupEntityId(null);
    setViewMode('cell');
    setSelectedEntityId('cell_mitochondrion');
    setIntroPhase('zooming-to-mito');
    focusCamera(HERO_MITO_ZOOM_CAMERA);

    scheduleTimeout(() => {
      setViewMode('organelle');
      setSelectedEntityId('inner_membrane');
      setIntroPhase('idle');
      focusCamera(DEFAULT_ORGANELLE_CAMERA);
    }, 1150);
  }, [clearScheduledTransitions, focusCamera, scheduleTimeout]);

  // Smooth magnification dive into the inner membrane cristae site where the ETC operates
  const diveFromCristaeToETC = useCallback(
    (onArrive: () => void) => {
      clearScheduledTransitions();
      setIntroPhase('idle');
      setPopupEntityId(null);
      setMitoZoomPhase('diving-to-cristae');
      setSelectedEntityId('cristae');
      focusCamera(MITO_CRISTAE_DIVE_CAMERA);

      scheduleTimeout(() => {
        setMitoZoomPhase('idle');
        onArrive();
      }, 1050);
    },
    [clearScheduledTransitions, focusCamera, scheduleTimeout],
  );

  // Cancel auto-zoom so user can explore the 3D Animal Cell interactively right away
  const handleStayInInteractiveCell = useCallback(() => {
    clearScheduledTransitions();
    setMitoZoomPhase('idle');
    setPopupEntityId(null);
    setViewMode('cell');
    setIntroPhase('idle');
    setSelectedEntityId('cell_mitochondrion');
    focusCamera(DEFAULT_CELL_CAMERA);
  }, [clearScheduledTransitions, focusCamera]);

  const metrics = useMemo(
    () => computeSimulationMetrics(experimentMode, activeInhibitorId, activeUncouplerId),
    [experimentMode, activeInhibitorId, activeUncouplerId],
  );

  // Switch between Animal Cell, Organelle, and ETC Membrane views cleanly
  const handleSelectView = useCallback(
    (nextView: ViewMode) => {
      if (nextView === 'etc' && viewMode === 'organelle') {
        setGuidedMode(false);
        diveFromCristaeToETC(() => {
          setViewMode('etc');
          setSelectedEntityId('complex_i');
          focusCamera(DEFAULT_ETC_CAMERA);
        });
        return;
      }

      clearScheduledTransitions();
      setIntroPhase('idle');
      setMitoZoomPhase('idle');
      setPopupEntityId(null);
      setGuidedMode(false);
      setViewMode(nextView);
      if (nextView === 'cell') {
        setSelectedEntityId('cell_mitochondrion');
        focusCamera(DEFAULT_CELL_CAMERA);
      } else if (nextView === 'organelle') {
        setSelectedEntityId('inner_membrane');
        focusCamera(DEFAULT_ORGANELLE_CAMERA);
      } else {
        setSelectedEntityId('complex_i');
        focusCamera(DEFAULT_ETC_CAMERA);
      }
    },
    [clearScheduledTransitions, diveFromCristaeToETC, focusCamera, viewMode],
  );

  // Smooth zoom-in transition from Organelle cristae into magnified ETC view
  const handleEnterETCFromOrganelle = useCallback(() => {
    if (viewMode === 'etc') return;
    diveFromCristaeToETC(() => {
      setViewMode('etc');
      setSelectedEntityId('complex_i');
      focusCamera(DEFAULT_ETC_CAMERA);
    });
  }, [diveFromCristaeToETC, focusCamera, viewMode]);

  const handleResetExperiment = useCallback(() => {
    setExperimentMode('normal');
    setActiveInhibitorId(null);
    setActiveUncouplerId(null);
    setIsPlaying(true);
    if (viewMode === 'etc') {
      focusCamera(DEFAULT_ETC_CAMERA);
    }
  }, [focusCamera, viewMode]);

  const handleChangeExperimentMode = useCallback(
    (mode: ExperimentMode) => {
      clearScheduledTransitions();
      setIntroPhase('idle');
      setMitoZoomPhase('idle');
      setPopupEntityId(null);
      setExperimentMode(mode);
      if (mode === 'normal') {
        setActiveInhibitorId(null);
        setActiveUncouplerId(null);
        if (viewMode === 'etc') focusCamera(DEFAULT_ETC_CAMERA);
      } else if (mode === 'inhibitor') {
        setActiveUncouplerId(null);
        const nextId = activeInhibitorId ?? 'rotenone';
        setActiveInhibitorId(nextId);
        const spec = INHIBITORS[nextId];
        setViewMode('etc');
        setSelectedEntityId(spec.targetEntityId);
        focusCamera(spec.cameraFocus);
      } else if (mode === 'uncoupler') {
        setActiveInhibitorId(null);
        const nextU = activeUncouplerId ?? 'dnp';
        setActiveUncouplerId(nextU);
        const spec = UNCOUPLERS[nextU];
        setViewMode('etc');
        focusCamera(spec.cameraFocus);
      }
    },
    [activeInhibitorId, activeUncouplerId, clearScheduledTransitions, focusCamera, viewMode],
  );

  const handleSelectInhibitor = useCallback(
    (id: InhibitorId) => {
      clearScheduledTransitions();
      setIntroPhase('idle');
      setMitoZoomPhase('idle');
      setPopupEntityId(null);
      const spec = INHIBITORS[id];
      setExperimentMode('inhibitor');
      setActiveInhibitorId(id);
      setActiveUncouplerId(null);
      setViewMode('etc');
      setSelectedEntityId(spec.targetEntityId);
      setIsPlaying(true);
      focusCamera(spec.cameraFocus);
    },
    [clearScheduledTransitions, focusCamera],
  );

  const handleSelectUncoupler = useCallback(
    (id: UncouplerId) => {
      clearScheduledTransitions();
      setIntroPhase('idle');
      setMitoZoomPhase('idle');
      setPopupEntityId(null);
      const spec = UNCOUPLERS[id];
      setExperimentMode('uncoupler');
      setActiveUncouplerId(id);
      setActiveInhibitorId(null);
      setViewMode('etc');
      setIsPlaying(true);
      focusCamera(spec.cameraFocus);
    },
    [clearScheduledTransitions, focusCamera],
  );

  const handleSelectEntity = useCallback(
    (id: EntityId) => {
      setSelectedEntityId(id);
      const info = ENTITY_CATALOG[id];
      if (info.scope === 'cell' || info.scope === 'organelle') {
        setPopupEntityId(id);
      } else {
        setPopupEntityId(null);
      }
      if (info.cameraFocus) {
        focusCamera(info.cameraFocus);
      }
    },
    [focusCamera],
  );

  const handleResetCamera = useCallback(() => {
    clearScheduledTransitions();
    setIntroPhase('idle');
    setMitoZoomPhase('idle');
    if (viewMode === 'cell') {
      focusCamera(DEFAULT_CELL_CAMERA);
    } else if (viewMode === 'organelle') {
      focusCamera(DEFAULT_ORGANELLE_CAMERA);
    } else {
      focusCamera(DEFAULT_ETC_CAMERA);
    }
  }, [clearScheduledTransitions, focusCamera, viewMode]);

  // Apply a Guided Seminar / Presentation Stage atomically — animating a cristae
  // zoom-in dive when moving from Mitochondrial Architecture into ETC Overview
  const applyStage = useCallback(
    (index: number) => {
      const safeIndex = Math.max(0, Math.min(GUIDED_STAGES.length - 1, index));
      const stage = GUIDED_STAGES[safeIndex];
      setStageIndex(safeIndex);

      if (viewMode === 'organelle' && stage.viewMode === 'etc') {
        diveFromCristaeToETC(() => {
          setViewMode(stage.viewMode);
          setExperimentMode(stage.experimentMode);
          setActiveInhibitorId(stage.inhibitorId);
          setActiveUncouplerId(stage.uncouplerId);
          setSelectedEntityId(stage.selectedEntityId);
          setIsPlaying(true);
          focusCamera(stage.camera);
        });
        return;
      }

      clearScheduledTransitions();
      setIntroPhase('idle');
      setMitoZoomPhase('idle');
      setPopupEntityId(null);
      setViewMode(stage.viewMode);
      setExperimentMode(stage.experimentMode);
      setActiveInhibitorId(stage.inhibitorId);
      setActiveUncouplerId(stage.uncouplerId);
      setSelectedEntityId(stage.selectedEntityId);
      setIsPlaying(true);
      focusCamera(stage.camera);
    },
    [clearScheduledTransitions, diveFromCristaeToETC, focusCamera, viewMode],
  );

  const handleToggleGuided = useCallback(() => {
    if (guidedMode) {
      setGuidedMode(false);
    } else {
      setGuidedMode(true);
      applyStage(0);
    }
  }, [applyStage, guidedMode]);

  const handleEnterPresentation = useCallback(() => {
    clearScheduledTransitions();
    setIntroPhase('idle');
    setPresentationMode(true);
    setGuidedMode(true);
    applyStage(guidedMode ? stageIndex : 0);
  }, [applyStage, clearScheduledTransitions, guidedMode, stageIndex]);

  // Return to Exploration: plays the Animal Cell -> Mitochondrion zoom-in intro animation,
  // then leaves the scene interactive!
  const handleExitPresentation = useCallback(() => {
    playCellToMitoIntro();
  }, [playCellToMitoIntro]);

  const handleStageQuickAction = useCallback(
    (mode: ExperimentMode, inhibitorId: InhibitorId | null, uncouplerId: UncouplerId | null) => {
      setExperimentMode(mode);
      setActiveInhibitorId(inhibitorId);
      setActiveUncouplerId(uncouplerId);
      setViewMode('etc');
      setIsPlaying(true);
      if (mode === 'inhibitor' && inhibitorId) {
        setSelectedEntityId(INHIBITORS[inhibitorId].targetEntityId);
      }
    },
    [],
  );

  // Keyboard shortcuts for seminar presentation & exploration
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'Escape' && presentationMode) {
        handleExitPresentation();
      } else if (e.key === 'h' || e.key === 'H') {
        if (!presentationMode) setDockCollapsed((c) => !c);
      } else if (e.key === 'ArrowRight' && (presentationMode || guidedMode)) {
        e.preventDefault();
        applyStage(stageIndex + 1);
      } else if (e.key === 'ArrowLeft' && (presentationMode || guidedMode)) {
        e.preventDefault();
        applyStage(stageIndex - 1);
      } else if (e.code === 'Space' && (!target || target.tagName !== 'BUTTON')) {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyStage, guidedMode, handleExitPresentation, presentationMode, stageIndex]);

  const hasActiveExperiment =
    (experimentMode === 'inhibitor' && activeInhibitorId !== null) ||
    (experimentMode === 'uncoupler' && activeUncouplerId !== null);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F8FAFC] text-[#14263D]">
      {/* Custom Neon Energy Cursor */}
      <NeonEnergyCursor />

      {/* Standard Top Bar (hidden during Full-Screen Presentation Mode) */}
      {!presentationMode && (
        <TopBar
          viewMode={viewMode}
          guidedMode={guidedMode}
          onSelectView={handleSelectView}
          onToggleGuided={handleToggleGuided}
          onEnterPresentation={handleEnterPresentation}
        />
      )}

      {/* Main Split Workspace: Dominant 3D Viewport + Optional Collapsible Learning Sidebar */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 relative overflow-hidden">
        {/* 3D Interactive Simulation Viewport */}
        <main className="relative flex-1 min-h-0 min-w-0 bg-[#F8FAFC]">
          <ETCSceneCanvas
            viewMode={viewMode}
            experimentMode={experimentMode}
            activeInhibitorId={activeInhibitorId}
            activeUncouplerId={activeUncouplerId}
            selectedEntityId={selectedEntityId}
            onSelectEntity={handleSelectEntity}
            onZoomToMitochondrion={handleZoomToMitochondrion}
            onEnterETC={handleEnterETCFromOrganelle}
            introPhase={introPhase}
            mitoZoomPhase={mitoZoomPhase}
            metrics={metrics}
            cameraPreset={cameraPreset}
            cameraTransitionKey={cameraTransitionKey}
            isPlaying={isPlaying}
            speed={speed}
            showLabels={showLabels}
            presentationMode={presentationMode}
          />

          {/* Cristae Zoom-In Status Banner (active during Mitochondrion -> ETC Overview magnification) */}
          {mitoZoomPhase === 'diving-to-cristae' && (
            <div
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 bg-white border border-[#20A69A] rounded-lg px-4 py-2 shadow-sm max-w-[92vw] ${
                presentationMode ? 'top-16' : 'bottom-24'
              }`}
            >
              <span className="text-xs font-semibold text-[#14263D] whitespace-nowrap">
                Magnifying Inner Membrane Cristae · Entering Electron Transport Chain...
              </span>
            </div>
          )}

          {/* Interactive Exploration HUD Overlays (hidden in Presentation Mode) */}
          {!presentationMode && (
            <>
              {/* Top-left Qualitative Live Indicators */}
              <div className="pointer-events-none absolute top-4 left-4 right-4 z-10 flex items-start justify-between">
                <QualitativeIndicators metrics={metrics} viewMode={viewMode} />
              </div>

              {/* Brief Organelle Note Pop-Up when clicking any named cell or organelle structure */}
              {popupEntityId && introPhase === 'idle' && mitoZoomPhase === 'idle' && (
                <div className="pointer-events-none absolute top-4 right-4 z-20">
                  <OrganellePopup
                    entity={ENTITY_CATALOG[popupEntityId]}
                    onClose={() => setPopupEntityId(null)}
                    onZoomToMitochondrion={handleZoomToMitochondrion}
                    onEnterETC={handleEnterETCFromOrganelle}
                  />
                </div>
              )}

              {/* Cinematic Intro Zoom Banner while diving from Animal Cell -> Mitochondrion */}
              {introPhase !== 'idle' && (
                <div className="pointer-events-auto absolute bottom-20 left-1/2 -translate-x-1/2 z-20 bg-white border border-[#E2E8F0] rounded-lg px-4 py-2.5 shadow-sm flex flex-wrap items-center justify-center gap-3 max-w-[92vw]">
                  <span className="text-xs font-semibold text-[#14263D] whitespace-nowrap">
                    {introPhase === 'showing-cell'
                      ? 'Eukaryotic Animal Cell · Locating Mitochondrion'
                      : 'Zooming into Mitochondrion...'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStayInInteractiveCell}
                      className="px-2.5 py-1 text-xs font-medium text-[#2878C8] border border-[#2878C8] rounded-md hover:bg-[#EFF6FF] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Explore Animal Cell
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectView('organelle')}
                      className="px-2.5 py-1 text-xs font-medium text-[#64748B] border border-[#E2E8F0] rounded-md hover:text-[#14263D] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Skip
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Centered Guided Bar + Collapsible Control Dock */}
              <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2.5 w-full px-4">
                {guidedMode && (
                  <PresentationOverlay
                    presentationMode={false}
                    stageIndex={stageIndex}
                    onSelectStage={applyStage}
                    onExitPresentation={handleExitPresentation}
                    onExitGuided={() => setGuidedMode(false)}
                    onQuickAction={handleStageQuickAction}
                    activeExperimentMode={experimentMode}
                    activeInhibitorId={activeInhibitorId}
                    activeUncouplerId={activeUncouplerId}
                    metrics={metrics}
                    viewMode={viewMode}
                    showLabels={showLabels}
                    onToggleLabels={() => setShowLabels((l) => !l)}
                    isPlaying={isPlaying}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                  />
                )}

                {introPhase === 'idle' && mitoZoomPhase === 'idle' && (
                  <BottomControlDock
                    isPlaying={isPlaying}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                    speed={speed}
                    onChangeSpeed={setSpeed}
                    onResetExperiment={handleResetExperiment}
                    onResetCamera={handleResetCamera}
                    showLabels={showLabels}
                    onToggleLabels={() => setShowLabels((l) => !l)}
                    sidebarOpen={sidebarOpen}
                    onToggleSidebar={() => setSidebarOpen((o) => !o)}
                    dockCollapsed={dockCollapsed}
                    onToggleDock={() => setDockCollapsed((c) => !c)}
                    hasActiveExperiment={hasActiveExperiment}
                  />
                )}
              </div>
            </>
          )}

          {/* Full-Screen Seminar Presentation HUD */}
          {presentationMode && (
            <PresentationOverlay
              presentationMode={true}
              stageIndex={stageIndex}
              onSelectStage={applyStage}
              onExitPresentation={handleExitPresentation}
              onExitGuided={() => setGuidedMode(false)}
              onQuickAction={handleStageQuickAction}
              activeExperimentMode={experimentMode}
              activeInhibitorId={activeInhibitorId}
              activeUncouplerId={activeUncouplerId}
              metrics={metrics}
              viewMode={viewMode}
              showLabels={showLabels}
              onToggleLabels={() => setShowLabels((l) => !l)}
              isPlaying={isPlaying}
              onTogglePlay={() => setIsPlaying((p) => !p)}
            />
          )}
        </main>

        {/* Contextual Learning & Experiment Sidebar */}
        {!presentationMode && sidebarOpen && (
          <LearningSidebar
            viewMode={viewMode}
            experimentMode={experimentMode}
            activeInhibitorId={activeInhibitorId}
            activeUncouplerId={activeUncouplerId}
            selectedEntityId={selectedEntityId}
            onChangeExperimentMode={handleChangeExperimentMode}
            onSelectInhibitor={handleSelectInhibitor}
            onSelectUncoupler={handleSelectUncoupler}
            onResetExperiment={handleResetExperiment}
            onZoomToMitochondrion={handleZoomToMitochondrion}
            onEnterETC={handleEnterETCFromOrganelle}
            onSelectEntity={handleSelectEntity}
          />
        )}
      </div>
    </div>
  );
}
