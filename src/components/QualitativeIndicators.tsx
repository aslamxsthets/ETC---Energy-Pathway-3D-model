import { ArrowDown, ArrowUp, Check, Minus, X } from 'lucide-react';
import type { QualitativeIndicator, QualitativeTone, SimulationMetrics, ViewMode } from '../types/simulation';

interface QualitativeIndicatorsProps {
  metrics: SimulationMetrics;
  viewMode: ViewMode;
  compact?: boolean;
}

function getToneStyle(tone: QualitativeTone) {
  switch (tone) {
    case 'blocked':
      return {
        text: 'text-[#B94A54]',
        bar: 'bg-[#DB6872]',
        Icon: X,
      };
    case 'warning':
      return {
        text: 'text-[#9A6318]',
        bar: 'bg-[#D99B38]',
        Icon: ArrowDown,
      };
    case 'elevated':
      return {
        text: 'text-[#B8572B]',
        bar: 'bg-[#D97B48]',
        Icon: ArrowUp,
      };
    default:
      return {
        text: 'text-[#167A70]',
        bar: 'bg-[#20A69A]',
        Icon: Check,
      };
  }
}

function IndicatorCell({ item }: { item: QualitativeIndicator }) {
  const { text, bar, Icon } = getToneStyle(item.tone);
  return (
    <div className="min-w-0 sm:min-w-[126px]">
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
        <span className="text-[10px] sm:text-[11px] font-medium text-[#64748B] truncate">
          {item.label}
        </span>
        <Icon className={`w-3 h-3 shrink-0 ${text}`} aria-hidden="true" />
      </div>
      <div
        className={`text-[11px] sm:text-[12px] font-semibold leading-tight truncate ${text}`}
        title={item.status}
      >
        {item.status}
      </div>
      <div className="mt-1 sm:mt-1.5 h-1 sm:h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${bar}`}
          style={{ width: `${Math.round(item.level * 100)}%` }}
        />
      </div>
    </div>
  );
}

export function QualitativeIndicators({
  metrics,
  viewMode,
  compact = false,
}: QualitativeIndicatorsProps) {
  const items: QualitativeIndicator[] = [
    metrics.indicators.electronFlow,
    metrics.indicators.protonGradient,
    metrics.indicators.oxygenConsumption,
    metrics.indicators.atpProduction,
  ];

  return (
    <div className="pointer-events-auto flex flex-col gap-1.5 sm:gap-2 max-w-[calc(100vw-4.75rem)] sm:max-w-[calc(100vw-2rem)]">
      <div className="bg-[#F7FBFF] border border-[#C8DCED] rounded-lg px-2.5 py-2 sm:px-4 sm:py-2.5 shadow-xs">
        <div
          className={`grid gap-x-3 gap-y-1.5 sm:gap-x-5 sm:gap-y-2.5 ${
            compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {items.map((item) => (
            <IndicatorCell key={item.label} item={item} />
          ))}
        </div>
      </div>

      {viewMode === 'etc' && !compact && (
        <div className="hidden md:inline-flex bg-[#F7FBFF] border border-[#C8DCED] rounded-md px-3 py-1.5 flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4A6580] self-start">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E59A24] inline-block" aria-hidden="true" />
            Electrons (e⁻)
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-full bg-[#20A69A] inline-block" aria-hidden="true" />
            Protons (H⁺)
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rotate-45 bg-[#D98A1C] inline-block" aria-hidden="true" />
            ATP
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#DB6872] inline-block" aria-hidden="true" />
            Inhibitor Site
          </span>
          <span className="inline-flex items-center gap-1 text-[#64748B] whitespace-nowrap">
            <Minus className="w-3 h-3" aria-hidden="true" />
            Click any complex to inspect
          </span>
        </div>
      )}
    </div>
  );
}
