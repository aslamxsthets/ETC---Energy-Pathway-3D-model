import { Maximize2 } from 'lucide-react';
import type { ViewMode } from '../types/simulation';

interface TopBarProps {
  viewMode: ViewMode;
  guidedMode: boolean;
  onSelectView: (view: ViewMode) => void;
  onToggleGuided: () => void;
  onEnterPresentation: () => void;
}

export function TopBar({
  viewMode,
  guidedMode,
  onSelectView,
  onToggleGuided,
  onEnterPresentation,
}: TopBarProps) {
  return (
    <header className="h-14 shrink-0 bg-white border-b border-[#E2E8F0] px-5 flex items-center justify-between gap-8 z-30">
      {/* Zone 1: Single-line Wordmark */}
      <button
        type="button"
        onClick={() => onSelectView('cell')}
        className="text-[15px] font-bold tracking-tight text-[#14263D] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878C8] rounded"
      >
        Mitochondrial ETC
      </button>

      {/* Zone 2: Clean Single-Line Navigation Links */}
      <nav aria-label="Simulation views" className="flex items-center gap-6 h-full">
        <button
          type="button"
          onClick={() => onSelectView('cell')}
          className={`h-full flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            viewMode === 'cell' && !guidedMode
              ? 'border-[#2878C8] text-[#14263D]'
              : 'border-transparent text-[#64748B] hover:text-[#14263D]'
          }`}
        >
          Animal Cell
        </button>

        <button
          type="button"
          onClick={() => onSelectView('organelle')}
          className={`h-full flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            viewMode === 'organelle' && !guidedMode
              ? 'border-[#2878C8] text-[#14263D]'
              : 'border-transparent text-[#64748B] hover:text-[#14263D]'
          }`}
        >
          Mitochondrion
        </button>

        <button
          type="button"
          onClick={() => onSelectView('etc')}
          className={`h-full flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            viewMode === 'etc' && !guidedMode
              ? 'border-[#2878C8] text-[#14263D]'
              : 'border-transparent text-[#64748B] hover:text-[#14263D]'
          }`}
        >
          ETC Membrane
        </button>

        <button
          type="button"
          onClick={onToggleGuided}
          className={`h-full flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
            guidedMode
              ? 'border-[#20A69A] text-[#14263D]'
              : 'border-transparent text-[#64748B] hover:text-[#14263D]'
          }`}
        >
          Guided Seminar
        </button>
      </nav>

      {/* Zone 3: Single Primary Action */}
      <div className="shrink-0">
        <button
          type="button"
          onClick={onEnterPresentation}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#14263D] hover:bg-[#1E3A5F] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2878C8]"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Presentation Mode</span>
        </button>
      </div>
    </header>
  );
}
