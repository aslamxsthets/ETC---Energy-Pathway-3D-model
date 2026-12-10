import {
  ChevronDown,
  ChevronUp,
  Compass,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  RotateCcw,
  Tag,
} from 'lucide-react';

interface BottomControlDockProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  speed: number;
  onChangeSpeed: (speed: number) => void;
  onResetExperiment: () => void;
  onResetCamera: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  dockCollapsed: boolean;
  onToggleDock: () => void;
  hasActiveExperiment: boolean;
}

export function BottomControlDock({
  isPlaying,
  onTogglePlay,
  speed,
  onChangeSpeed,
  onResetExperiment,
  onResetCamera,
  showLabels,
  onToggleLabels,
  sidebarOpen,
  onToggleSidebar,
  dockCollapsed,
  onToggleDock,
  hasActiveExperiment,
}: BottomControlDockProps) {
  return (
    <div className="pointer-events-auto flex flex-col items-center">
      {/* Collapse / Expand tab */}
      <button
        type="button"
        onClick={onToggleDock}
        aria-label={dockCollapsed ? 'Show simulation controls' : 'Hide simulation controls'}
        className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-[#E2E8F0] rounded-md text-[11px] font-medium text-[#475569] hover:text-[#14263D] hover:border-[#CBD5E1] transition-colors cursor-pointer"
      >
        {dockCollapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {!dockCollapsed && (
        <div className="bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2 shadow-sm flex flex-wrap items-center justify-center gap-2.5 max-w-[94vw]">
          {/* Play / Pause */}
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#2878C8] text-white hover:bg-[#1E62A8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Start</span>
              </>
            )}
          </button>

          {/* Reset Experiment */}
          <button
            type="button"
            onClick={onResetExperiment}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hasActiveExperiment
                ? 'border-[#DB6872] text-[#B94A54] bg-[#FDF2F3] hover:bg-[#FCE6E8]'
                : 'border-[#E2E8F0] text-[#14263D] bg-white hover:bg-[#F8FAFC]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <div className="h-5 w-px bg-[#E2E8F0] hidden sm:block" aria-hidden="true" />

          {/* Simulation Speed Slider */}
          <label className="inline-flex items-center gap-2 text-xs text-[#475569] px-1 whitespace-nowrap">
            <span className="font-medium">Speed</span>
            <input
              type="range"
              min={0.25}
              max={2.0}
              step={0.25}
              value={speed}
              onChange={(e) => onChangeSpeed(parseFloat(e.target.value))}
              aria-label="Simulation speed"
              className="sci-slider w-20 sm:w-24"
            />
            <span className="font-mono tabular-nums text-[11px] font-semibold text-[#14263D] w-9 text-right">
              {speed.toFixed(2)}×
            </span>
          </label>

          <div className="h-5 w-px bg-[#E2E8F0] hidden sm:block" aria-hidden="true" />

          {/* Camera Reset */}
          <button
            type="button"
            onClick={onResetCamera}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#14263D] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#2878C8]" aria-hidden="true" />
            <span>Reset Camera</span>
          </button>

          {/* 3D Labels Toggle */}
          <button
            type="button"
            onClick={onToggleLabels}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showLabels
                ? 'border-[#2878C8] text-[#2878C8] bg-[#EFF6FF]'
                : 'border-[#E2E8F0] text-[#64748B] bg-white hover:text-[#14263D]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showLabels ? 'Labels On' : 'Labels Off'}</span>
          </button>

          {/* Inspector Drawer Toggle */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#14263D] border border-[#E2E8F0] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sidebarOpen ? (
              <>
                <PanelRightClose className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                <span>Hide Panel</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5 text-[#2878C8]" aria-hidden="true" />
                <span>Experiments & Info</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
