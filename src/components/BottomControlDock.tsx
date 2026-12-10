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
    <div className="pointer-events-auto flex flex-col items-center max-w-full">
      {/* Collapse / Expand tab */}
      <button
        type="button"
        onClick={onToggleDock}
        aria-label={dockCollapsed ? 'Show simulation controls' : 'Hide simulation controls'}
        className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 bg-[#F7FBFF] border border-[#C8DCED] rounded-md text-[11px] font-medium text-[#4A6580] hover:text-[#0F243C] hover:border-[#9EC1DE] transition-colors cursor-pointer"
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
        <div className="bg-[#F7FBFF] border border-[#C8DCED] rounded-xl sm:rounded-lg px-2.5 sm:px-3.5 py-2 shadow-sm flex flex-nowrap sm:flex-wrap items-center justify-start sm:justify-center gap-2 sm:gap-2.5 max-w-[96vw] overflow-x-auto no-scrollbar">
          {/* Play / Pause */}
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 text-xs font-semibold rounded-md bg-[#1D70C4] text-white hover:bg-[#175B9F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

          {/* Inspector Drawer Toggle (placed near front on mobile for fast thumb access to Inhibitors & Info) */}
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`sm:order-last inline-flex items-center gap-1.5 px-2.5 py-2 sm:py-1.5 text-xs font-semibold sm:font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sidebarOpen
                ? 'border-[#1D70C4] text-[#1D70C4] bg-[#EFF6FF] sm:border-[#E2E8F0] sm:text-[#14263D] sm:bg-white sm:hover:bg-[#F8FAFC]'
                : 'border-[#1D70C4] text-[#0F243C] bg-[#EAF3FA] sm:border-[#E2E8F0] sm:text-[#14263D] sm:bg-white sm:hover:bg-[#F8FAFC]'
            }`}
          >
            {sidebarOpen ? (
              <>
                <PanelRightClose className="w-3.5 h-3.5 text-[#1D70C4] sm:text-[#64748B]" aria-hidden="true" />
                <span className="sm:hidden">Panel</span>
                <span className="hidden sm:inline">Hide Panel</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="w-3.5 h-3.5 text-[#2878C8]" aria-hidden="true" />
                <span className="sm:hidden">Experiments</span>
                <span className="hidden sm:inline">Experiments & Info</span>
              </>
            )}
          </button>

          {/* Reset Experiment */}
          <button
            type="button"
            onClick={onResetExperiment}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              hasActiveExperiment
                ? 'border-[#DB6872] text-[#B94A54] bg-[#FDF2F3] hover:bg-[#FCE6E8]'
                : 'border-[#E2E8F0] text-[#14263D] bg-white hover:bg-[#F8FAFC]'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>

          <div className="h-5 w-px bg-[#E2E8F0] shrink-0 hidden sm:block" aria-hidden="true" />

          {/* Simulation Speed Slider */}
          <label className="inline-flex items-center gap-1.5 sm:gap-2 text-xs text-[#475569] px-1 whitespace-nowrap shrink-0">
            <span className="font-medium hidden sm:inline">Speed</span>
            <input
              type="range"
              min={0.25}
              max={2.0}
              step={0.25}
              value={speed}
              onChange={(e) => onChangeSpeed(parseFloat(e.target.value))}
              aria-label="Simulation speed"
              className="sci-slider w-16 sm:w-24"
            />
            <span className="font-mono tabular-nums text-[11px] font-semibold text-[#14263D] w-9 text-right">
              {speed.toFixed(2)}×
            </span>
          </label>

          <div className="h-5 w-px bg-[#E2E8F0] shrink-0 hidden sm:block" aria-hidden="true" />

          {/* Camera Reset */}
          <button
            type="button"
            onClick={onResetCamera}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 sm:py-1.5 text-xs font-medium text-[#14263D] border border-[#E2E8F0] rounded-md bg-white hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#2878C8]" aria-hidden="true" />
            <span className="sm:hidden">Camera</span>
            <span className="hidden sm:inline">Reset Camera</span>
          </button>

          {/* 3D Labels Toggle */}
          <button
            type="button"
            onClick={onToggleLabels}
            className={`inline-flex items-center gap-1.5 px-2.5 py-2 sm:py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showLabels
                ? 'border-[#2878C8] text-[#2878C8] bg-[#EFF6FF]'
                : 'border-[#E2E8F0] text-[#64748B] bg-white hover:text-[#14263D]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="sm:hidden">{showLabels ? 'Labels' : 'Hidden'}</span>
            <span className="hidden sm:inline">{showLabels ? 'Labels On' : 'Labels Off'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
