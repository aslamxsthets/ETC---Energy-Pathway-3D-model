import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Minimize2,
  Pause,
  Play,
  Table2,
  Tag,
} from 'lucide-react';
import { GUIDED_STAGES } from '../data/biochemistry';
import { QualitativeIndicators } from './QualitativeIndicators';
import { SeminarQuizPanel } from './SeminarQuizPanel';
import type {
  ExperimentMode,
  InhibitorId,
  SimulationMetrics,
  UncouplerId,
  ViewMode,
} from '../types/simulation';

interface PresentationOverlayProps {
  presentationMode: boolean;
  stageIndex: number;
  onSelectStage: (index: number) => void;
  onExitPresentation: () => void;
  onExitGuided: () => void;
  onQuickAction: (
    mode: ExperimentMode,
    inhibitorId: InhibitorId | null,
    uncouplerId: UncouplerId | null,
  ) => void;
  activeExperimentMode: ExperimentMode;
  activeInhibitorId: InhibitorId | null;
  activeUncouplerId: UncouplerId | null;
  metrics: SimulationMetrics;
  viewMode: ViewMode;
  showLabels: boolean;
  onToggleLabels: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  laserActive: boolean;
  onToggleLaser: () => void;
  onOpenComparison: () => void;
  onRevealQuizQuestion: (questionId: string) => void;
}

export function PresentationOverlay({
  presentationMode,
  stageIndex,
  onSelectStage,
  onExitPresentation,
  onExitGuided,
  onQuickAction,
  activeExperimentMode,
  activeInhibitorId,
  activeUncouplerId,
  metrics,
  viewMode,
  showLabels,
  onToggleLabels,
  isPlaying,
  onTogglePlay,
  laserActive,
  onToggleLaser,
  onOpenComparison,
  onRevealQuizQuestion,
}: PresentationOverlayProps) {
  const stage = GUIDED_STAGES[stageIndex] ?? GUIDED_STAGES[0];
  const total = GUIDED_STAGES.length;

  // Interactive Guided Seminar Banner (non-fullscreen)
  if (!presentationMode) {
    return (
      <div className="pointer-events-none flex flex-col items-center gap-2.5 w-full">
        {stage.isQuizStage && (
          <div className="w-full max-h-[52vh] overflow-y-auto sci-scroll px-1">
            <SeminarQuizPanel compact onRevealQuestion={onRevealQuizQuestion} />
          </div>
        )}
        <div className="pointer-events-auto bg-[#F7FBFF] border border-[#C8DCED] rounded-lg px-4 py-3 shadow-sm max-w-[680px] w-[92vw]">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#20A69A] font-semibold">
              <span>
                Stage {stage.stepNumber} of {total}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#64748B] font-sans font-medium">{stage.subtitle}</span>
            </div>
            <h3 className="text-sm font-bold text-[#14263D] mt-0.5">{stage.title}</h3>
            <p className="text-xs text-[#334155] mt-1 leading-relaxed">{stage.talkingPoint}</p>
          </div>

          <button
            type="button"
            onClick={onExitGuided}
            className="text-xs font-medium text-[#64748B] hover:text-[#14263D] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Close Guide
          </button>
        </div>

        <div className="mt-2.5 pt-2.5 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {stage.quickActions?.map((qa) => {
              const isSelected =
                activeExperimentMode === qa.experimentMode &&
                (qa.inhibitorId ?? null) === activeInhibitorId &&
                (qa.uncouplerId ?? null) === activeUncouplerId;
              return (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() =>
                    onQuickAction(qa.experimentMode, qa.inhibitorId ?? null, qa.uncouplerId ?? null)
                  }
                  className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#14263D] text-white border-[#14263D]'
                      : 'bg-[#F8FAFC] text-[#14263D] border-[#E2E8F0] hover:border-[#2878C8]'
                  }`}
                >
                  {qa.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={stageIndex === 0}
              onClick={() => onSelectStage(Math.max(0, stageIndex - 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#E2E8F0] rounded-md text-[#14263D] hover:bg-[#F8FAFC] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={stageIndex === total - 1}
              onClick={() => onSelectStage(Math.min(total - 1, stageIndex + 1))}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#2878C8] text-white rounded-md hover:bg-[#1E62A8] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Next Stage</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
        </div>
      </div>
    );
  }

  // Full-Screen Seminar Presentation Mode
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between p-5">
      {/* Top Minimal Presenter Header */}
      <div className="flex items-start justify-between gap-4 pr-[76px]">
        <div className="pointer-events-auto flex flex-col gap-2">
          <div className="bg-[#F7FBFF] border border-[#C8DCED] rounded-lg px-4 py-2.5 shadow-xs">
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#1D70C4] font-semibold">
              <span>
                {String(stage.stepNumber).padStart(2, '0')} / {String(total).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-sans text-[#4A6580] font-medium">
                MITOCHONDRIAL ETC SEMINAR
              </span>
            </div>
            <h1 className="text-lg font-bold text-[#0F243C] mt-0.5 text-balance">{stage.title}</h1>
          </div>
          {!stage.isQuizStage && (
            <QualitativeIndicators metrics={metrics} viewMode={viewMode} compact />
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onToggleLaser}
            title="Toggle Presenter Laser Pointer (Shortcut: L)"
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border rounded-md transition-colors cursor-pointer ${
              laserActive
                ? 'bg-[#E11D48] text-white border-[#BE123C]'
                : 'bg-[#F7FBFF] border-[#C8DCED] text-[#0F243C] hover:bg-[#EAF3FA]'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{laserActive ? 'Laser On' : 'Laser'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenComparison}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#F7FBFF] border border-[#C8DCED] text-[#0F243C] hover:bg-[#EAF3FA] rounded-md cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5 text-[#1D70C4]" aria-hidden="true" />
            <span>Compare</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#F7FBFF] border border-[#C8DCED] text-[#0F243C] hover:bg-[#EAF3FA] rounded-md cursor-pointer"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLabels}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#F7FBFF] border border-[#C8DCED] text-[#0F243C] hover:bg-[#EAF3FA] rounded-md cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5 text-[#1D70C4]" aria-hidden="true" />
            <span>{showLabels ? 'Hide Labels' : 'Show Labels'}</span>
          </button>

          <button
            type="button"
            onClick={onExitPresentation}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#0F243C] text-white hover:bg-[#1D70C4] rounded-md cursor-pointer"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to Exploration</span>
          </button>
        </div>
      </div>

      {/* Centered Live Voting Q&A Stage on Slide 8 */}
      {stage.isQuizStage && (
        <div className="flex-1 min-h-0 flex items-center justify-center my-3 overflow-y-auto sci-scroll">
          <SeminarQuizPanel onRevealQuestion={onRevealQuizQuestion} />
        </div>
      )}

      {/* Bottom Minimal Presenter Stage Deck */}
      <div className="pointer-events-auto mx-auto w-full max-w-4xl bg-[#F7FBFF] border border-[#C8DCED] rounded-lg px-5 py-3.5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-[#14263D] font-medium leading-relaxed">
              {stage.talkingPoint}
            </p>
            <p className="text-xs text-[#20A69A] font-medium mt-1">
              Key point: {stage.keyTakeaway}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {stage.quickActions?.map((qa) => {
              const isSelected =
                activeExperimentMode === qa.experimentMode &&
                (qa.inhibitorId ?? null) === activeInhibitorId &&
                (qa.uncouplerId ?? null) === activeUncouplerId;
              return (
                <button
                  key={qa.label}
                  type="button"
                  onClick={() =>
                    onQuickAction(qa.experimentMode, qa.inhibitorId ?? null, qa.uncouplerId ?? null)
                  }
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#DB6872] text-white border-[#C5535D]'
                      : 'bg-[#F8FAFC] text-[#14263D] border-[#E2E8F0] hover:border-[#2878C8]'
                  }`}
                >
                  {qa.label}
                </button>
              );
            })}

            <div className="flex items-center gap-1.5 ml-1">
              <button
                type="button"
                disabled={stageIndex === 0}
                onClick={() => onSelectStage(Math.max(0, stageIndex - 1))}
                aria-label="Previous seminar stage"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E8F0] rounded-md text-[#14263D] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={stageIndex === total - 1}
                onClick={() => onSelectStage(Math.min(total - 1, stageIndex + 1))}
                aria-label="Next seminar stage"
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#2878C8] text-white rounded-md hover:bg-[#1E62A8] disabled:opacity-40 cursor-pointer"
              >
                <span>Reveal Next</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Clean Stage Progress Dots */}
        <div className="mt-3 flex items-center gap-1.5">
          {GUIDED_STAGES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSelectStage(idx)}
              title={`${s.stepNumber}. ${s.title}`}
              className={`h-1.5 flex-1 rounded-full transition-colors cursor-pointer ${
                idx === stageIndex
                  ? 'bg-[#2878C8]'
                  : idx < stageIndex
                    ? 'bg-[#20A69A]/60'
                    : 'bg-[#E2E8F0] hover:bg-[#CBD5E1]'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
