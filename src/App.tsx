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
import { CreatorNotch } from './components/CreatorNotch';
import { ComparisonModal } from './components/ComparisonModal';
import { PresenterLaser } from './components/PresenterLaser';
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
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true,
  );
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [guidedMode, setGuidedMode] = useState<boolean>(false);
  const [presentationMode, setPresentationMode] = useState<boolean>(false);
  const [stageIndex, setStageIndex] = useState<number>(0);

  const [comparisonOpen, setComparisonOpen] = useState<boolean>(false);
  const [laserActive, setLaserActive] = useState<boolean>(false);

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
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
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
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarOpen(false);
    }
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
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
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
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarOpen(false);
      }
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
    setLaserActive(false);
    setComparisonOpen(false);
    playCellToMitoIntro();
  }, [playCellToMitoIntro]);

  const handleToggleLaser = useCallback(() => {
    setLaserActive((prev) => !prev);
  }, []);

  const handleStageQuickAction = useCallback(
    (mode: ExperimentMode, inhibitorId: InhibitorId | null, uncouplerId: UncouplerId | null) => {
      setExperimentMode(mode);
      setActiveInhibitorId(inhibitorId);
      setActiveUncouplerId(uncouplerId);
      setViewMode('etc');
      setIsPlaying(true);
      if (mode === 'inhibitor' && inhibitorId) {
        setSelectedEntityId(INHIBITORS[inhibitorId].targetEntityId);
        focusCamera(INHIBITORS[inhibitorId].cameraFocus);
      } else if (mode === 'uncoupler' && uncouplerId) {
        focusCamera(UNCOUPLERS[uncouplerId].cameraFocus);
      } else {
        focusCamera(DEFAULT_ETC_CAMERA);
      }
    },
    [focusCamera],
  );

  // Auto-focus the exact 3D complex & live simulation state when revealing a Slide 8 quiz answer
  const handleRevealQuizQuestion = useCallback(
    (questionId: string) => {
      setViewMode('etc');
      setIsPlaying(true);
      if (questionId === 'q1') {
        setExperimentMode('normal');
        setActiveInhibitorId(null);
        setActiveUncouplerId(null);
        setSelectedEntityId('complex_i');
        focusCamera(DEFAULT_ETC_CAMERA);
      } else if (questionId === 'q2') {
        setExperimentMode('inhibitor');
        setActiveInhibitorId('rotenone');
        setActiveUncouplerId(null);
        setSelectedEntityId('complex_i');
        focusCamera(INHIBITORS.rotenone.cameraFocus);
      } else if (questionId === 'q3') {
        setExperimentMode('inhibitor');
        setActiveInhibitorId('malonate');
        setActiveUncouplerId(null);
        setSelectedEntityId('complex_ii');
        focusCamera(INHIBITORS.malonate.cameraFocus);
      } else if (questionId === 'q4') {
        setExperimentMode('inhibitor');
        setActiveInhibitorId('antimycin_a');
        setActiveUncouplerId(null);
        setSelectedEntityId('complex_iii');
        focusCamera(INHIBITORS.antimycin_a.cameraFocus);
      } else if (questionId === 'q5') {
        setExperimentMode('uncoupler');
        setActiveInhibitorId(null);
        setActiveUncouplerId('dnp');
        setSelectedEntityId(null);
        focusCamera(UNCOUPLERS.dnp.cameraFocus);
      }
    },
    [focusCamera],
  );

  const handleLaunchComparisonDemo = useCallback(
    (mode: ExperimentMode, inhibitorId: InhibitorId | null, uncouplerId: UncouplerId | null) => {
      setComparisonOpen(false);
      handleStageQuickAction(mode, inhibitorId, uncouplerId);
    },
    [handleStageQuickAction],
  );

  // Keyboard shortcuts for seminar presentation & exploration
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.key === 'Escape' && comparisonOpen) {
        setComparisonOpen(false);
      } else if (e.key === 'Escape' && presentationMode) {
        handleExitPresentation();
      } else if ((e.key === 'l' || e.key === 'L') && presentationMode) {
        handleToggleLaser();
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
  }, [
    applyStage,
    comparisonOpen,
    guidedMode,
    handleExitPresentation,
    handleToggleLaser,
    presentationMode,
    stageIndex,
  ]);

  const hasActiveExperiment =
    (experimentMode === 'inhibitor' && activeInhibitorId !== null) ||
    (experimentMode === 'uncoupler' && activeUncouplerId !== null);

  return (
    <div className="h-[100dvh] w-screen flex flex-col overflow-hidden bg-[#E4EFF8] text-[#0F243C]">
      {/* Custom Neon Energy Cursor (auto-pauses on touch devices & when Presenter Laser is active) */}
      <NeonEnergyCursor />

      {/* Lecture-Hall Presenter Laser Pointer (Presentation Mode) */}
      <PresenterLaser active={presentationMode && laserActive} />

      {/* Persistent Top-Right Creator Notch + 10s Mini Origami Rocket Crash Sequence */}
      <CreatorNotch />

      {/* Inhibitor vs. Uncoupler Side-by-Side Comparison Matrix Overlay */}
      {comparisonOpen && (
        <ComparisonModal
          onClose={() => setComparisonOpen(false)}
          onLaunchDemo={handleLaunchComparisonDemo}
        />
      )}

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

      {/* Main Split Workspace: Dominant 3D Viewport + Optional Collapsible Learning Sidebar / Mobile Sheet */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative overflow-hidden">
        {/* 3D Interactive Simulation Viewport */}
        <main className="relative flex-1 min-h-0 min-w-0 bg-[#DCEBF6]">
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
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-30 bg-[#F7FBFF] border border-[#139C8F] rounded-lg px-3.5 py-2 shadow-sm max-w-[92vw] ${
                presentationMode ? 'top-16' : 'bottom-24'
              }`}
            >
              <span className="text-[11px] sm:text-xs font-semibold text-[#0F243C] block truncate">
                Magnifying Inner Membrane Cristae · Entering ETC...
              </span>
            </div>
          )}

          {/* Interactive Exploration HUD Overlays (hidden in Presentation Mode) */}
          {!presentationMode && (
            <>
              {/* Top-left Qualitative Live Indicators */}
              <div className="pointer-events-none absolute top-2.5 left-2.5 right-2.5 sm:top-4 sm:left-4 sm:right-4 z-10 flex items-start justify-between">
                <QualitativeIndicators metrics={metrics} viewMode={viewMode} />
              </div>

              {/* Brief Organelle Note Pop-Up when clicking any named cell or organelle structure */}
              {popupEntityId && introPhase === 'idle' && mitoZoomPhase === 'idle' && (
                <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 sm:bottom-auto sm:left-auto sm:translate-x-0 sm:top-16 sm:right-4 z-20">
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
                <div className="pointer-events-auto absolute bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-20 bg-[#F7FBFF] border border-[#C8DCED] rounded-lg px-3.5 sm:px-4 py-2 sm:py-2.5 shadow-sm flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-[94vw]">
                  <span className="text-[11px] sm:text-xs font-semibold text-[#14263D] text-center">
                    {introPhase === 'showing-cell'
                      ? 'Eukaryotic Animal Cell · Locating Mitochondrion'
                      : 'Zooming into Mitochondrion...'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStayInInteractiveCell}
                      className="px-2.5 py-1.5 sm:py-1 text-xs font-medium text-[#2878C8] border border-[#2878C8] rounded-md hover:bg-[#EFF6FF] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Explore Cell
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectView('organelle')}
                      className="px-2.5 py-1.5 sm:py-1 text-xs font-medium text-[#64748B] border border-[#E2E8F0] rounded-md hover:text-[#14263D] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Skip
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Centered Guided Bar + Collapsible Control Dock */}
              <div className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 w-full px-2 sm:px-4 pb-safe">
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
                    laserActive={laserActive}
                    onToggleLaser={handleToggleLaser}
                    onOpenComparison={() => setComparisonOpen(true)}
                    onRevealQuizQuestion={handleRevealQuizQuestion}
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
              laserActive={laserActive}
              onToggleLaser={handleToggleLaser}
              onOpenComparison={() => setComparisonOpen(true)}
              onRevealQuizQuestion={handleRevealQuizQuestion}
            />
          )}
        </main>

        {/* Contextual Learning & Experiment Sidebar (Slide-up Drawer on mobile/tablet, Docked on lg+) */}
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
            onOpenComparison={() => {
              if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                setSidebarOpen(false);
              }
              setComparisonOpen(true);
            }}
            onClose={() => setSidebarOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
