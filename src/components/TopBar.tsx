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
  const navItems: Array<{
    key: string;
    label: string;
    active: boolean;
    activeBorder: string;
    onClick: () => void;
  }> = [
    {
      key: 'cell',
      label: 'Animal Cell',
      active: viewMode === 'cell' && !guidedMode,
      activeBorder: 'border-[#1D70C4] text-[#0F243C]',
      onClick: () => onSelectView('cell'),
    },
    {
      key: 'organelle',
      label: 'Mitochondrion',
      active: viewMode === 'organelle' && !guidedMode,
      activeBorder: 'border-[#1D70C4] text-[#0F243C]',
      onClick: () => onSelectView('organelle'),
    },
    {
      key: 'etc',
      label: 'ETC Membrane',
      active: viewMode === 'etc' && !guidedMode,
      activeBorder: 'border-[#1D70C4] text-[#0F243C]',
      onClick: () => onSelectView('etc'),
    },
    {
      key: 'guided',
      label: 'Guided Seminar',
      active: guidedMode,
      activeBorder: 'border-[#139C8F] text-[#0F243C]',
      onClick: onToggleGuided,
    },
  ];

  return (
    <header className="shrink-0 bg-[#F7FBFF] border-b border-[#C8DCED] z-30">
      {/* Primary Row: Brand + Desktop Nav + Primary Action (leaves clean room for top-right notch) */}
      <div className="h-12 sm:h-14 pl-3.5 pr-[68px] sm:pl-5 sm:pr-[88px] flex items-center justify-between gap-3 lg:gap-6">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('cell')}
          className="text-[14px] sm:text-[15px] font-bold tracking-tight text-[#0F243C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D70C4] rounded"
        >
          Mitochondrial ETC
        </button>

        {/* Zone 2 (Desktop lg+): Clean Single-Line Navigation Links */}
        <nav aria-label="Simulation views" className="hidden lg:flex items-center gap-6 h-full">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              className={`h-full flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                item.active
                  ? item.activeBorder
                  : 'border-transparent text-[#4A6580] hover:text-[#0F243C]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onEnterPresentation}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold text-white bg-[#0F243C] hover:bg-[#1D70C4] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D70C4]"
          >
            <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Present</span>
            <span className="hidden sm:inline">Presentation Mode</span>
          </button>
        </div>
      </div>

      {/* Mobile & Tablet (< lg) Compact Single-Line Scrollable View Strip */}
      <nav
        aria-label="Simulation views mobile"
        className="lg:hidden h-10 px-3.5 sm:px-5 border-t border-[#DCEAF6] flex items-center gap-5 overflow-x-auto no-scrollbar"
      >
        {navItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={item.onClick}
            className={`h-full flex items-center text-xs sm:text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
              item.active
                ? item.activeBorder
                : 'border-transparent text-[#4A6580] hover:text-[#0F243C]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
