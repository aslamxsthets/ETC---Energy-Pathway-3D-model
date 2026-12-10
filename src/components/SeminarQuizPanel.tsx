import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Users,
  XCircle,
} from 'lucide-react';
import { SEMINAR_QUIZ_QUESTIONS } from '../data/biochemistry';
import type { QuizOptionKey } from '../types/simulation';

type VoteMap = Record<QuizOptionKey, number>;

const TIMER_PRESETS = [15, 30, 45] as const;

function createEmptyVotes(): VoteMap {
  return { A: 0, B: 0, C: 0, D: 0 };
}

interface SeminarQuizPanelProps {
  compact?: boolean;
  onRevealQuestion?: (questionId: string) => void;
}

/**
 * Interactive Audience Voting Q&A Board for Presentation Slide 8 ("Test Your Understanding").
 * Features live audience vote inputs (clean leading-zero replacement), configurable per-question
 * countdown timer, green/red answer reveal, and automatic 3D complex focus
 * with an instant "Inspect 3D Scene" minimize toggle.
 */
export function SeminarQuizPanel({ compact = false, onRevealQuestion }: SeminarQuizPanelProps) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [votesByQuestion, setVotesByQuestion] = useState<Record<string, VoteMap>>(() => {
    const init: Record<string, VoteMap> = {};
    SEMINAR_QUIZ_QUESTIONS.forEach((q) => {
      init[q.id] = createEmptyVotes();
    });
    return init;
  });
  const [revealedByQuestion, setRevealedByQuestion] = useState<Record<string, boolean>>({});
  const [peeking3D, setPeeking3D] = useState(false);

  // Per-question audience voting countdown timer
  const [timerPreset, setTimerPreset] = useState<number>(30);
  const [secondsLeft, setSecondsLeft] = useState<number>(30);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const question = SEMINAR_QUIZ_QUESTIONS[questionIndex] ?? SEMINAR_QUIZ_QUESTIONS[0];
  const votes = votesByQuestion[question.id] ?? createEmptyVotes();
  const isRevealed = Boolean(revealedByQuestion[question.id]);

  const totalVotes = votes.A + votes.B + votes.C + votes.D;
  const correctVotes = votes[question.correctKey];
  const correctPct = totalVotes > 0 ? Math.round((correctVotes / totalVotes) * 100) : 0;

  // Countdown tick effect
  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }

    const id = window.setTimeout(() => {
      const next = secondsLeft - 1;
      setSecondsLeft(next);
      if (next === 0) {
        setTimerRunning(false);
      }
    }, 1000);

    return () => window.clearTimeout(id);
  }, [timerRunning, secondsLeft]);

  const goToQuestion = (nextIdx: number) => {
    const safeIdx = Math.max(0, Math.min(SEMINAR_QUIZ_QUESTIONS.length - 1, nextIdx));
    setQuestionIndex(safeIdx);
    setTimerRunning(false);
    setSecondsLeft(timerPreset);
    setPeeking3D(false);
  };

  const handleSelectTimerPreset = (sec: number) => {
    setTimerPreset(sec);
    setSecondsLeft(sec);
    setTimerRunning(false);
  };

  const handleToggleTimer = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(timerPreset);
      setTimerRunning(true);
    } else {
      setTimerRunning((r) => !r);
    }
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    setSecondsLeft(timerPreset);
  };

  const setOptionVotes = (key: QuizOptionKey, rawValue: number) => {
    const clamped = Number.isNaN(rawValue) ? 0 : Math.max(0, Math.min(999, Math.floor(rawValue)));
    setVotesByQuestion((prev) => ({
      ...prev,
      [question.id]: {
        ...(prev[question.id] ?? createEmptyVotes()),
        [key]: clamped,
      },
    }));
  };

  const adjustVotes = (key: QuizOptionKey, delta: number) => {
    setOptionVotes(key, (votes[key] ?? 0) + delta);
  };

  const toggleReveal = () => {
    const nextRevealed = !isRevealed;
    setRevealedByQuestion((prev) => ({
      ...prev,
      [question.id]: nextRevealed,
    }));

    if (nextRevealed) {
      setTimerRunning(false);
      onRevealQuestion?.(question.id);
    }
  };

  const resetCurrentQuestion = () => {
    setVotesByQuestion((prev) => ({
      ...prev,
      [question.id]: createEmptyVotes(),
    }));
    setRevealedByQuestion((prev) => ({
      ...prev,
      [question.id]: false,
    }));
    setTimerRunning(false);
    setSecondsLeft(timerPreset);
  };

  // Minimized "Inspecting 3D Answer Scene" floating bar so presenter can showcase the auto-focused 3D complex unobstructed
  if (peeking3D && !compact) {
    return (
      <div className="pointer-events-auto self-start mt-2 bg-[#0F243C] text-white border border-[#20A69A] rounded-xl px-4 py-2.5 shadow-lg flex flex-wrap items-center gap-3 animate-popup-enter">
        <div className="flex items-center gap-2 text-xs">
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" aria-hidden="true" />
          <span className="font-mono text-[#5CE1D4] font-semibold">Q{question.number}</span>
          <span className="font-semibold">Answer: {question.answerExplanation}</span>
        </div>
        <button
          type="button"
          onClick={() => setPeeking3D(false)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#20A69A] hover:bg-[#1A8A7F] text-white rounded-lg transition-colors cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Return to Q&A Board</span>
        </button>
      </div>
    );
  }

  const timerPct = timerPreset > 0 ? Math.round((secondsLeft / timerPreset) * 100) : 0;
  const timerUrgent = secondsLeft > 0 && secondsLeft <= 5;
  const timerWarn = secondsLeft > 5 && secondsLeft <= 10;
  const formattedTime = `00:${String(secondsLeft).padStart(2, '0')}`;

  return (
    <div
      className={`pointer-events-auto w-full mx-auto bg-[#F8FBFF] border border-[#BFD6EA] rounded-2xl shadow-xl overflow-hidden ${
        compact ? 'max-w-[680px]' : 'max-w-3xl'
      }`}
    >
      {/* Top Question Selector & Audience Countdown Timer Bar */}
      <div className="bg-[#0F243C] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-mono uppercase tracking-wider text-[#5CE1D4] font-semibold">
            Test Your Understanding
          </span>
          <span className="text-[#4A6580]" aria-hidden="true">
            ·
          </span>
          <span className="text-xs font-medium text-[#CFE2F3]">
            Q{question.number} / {SEMINAR_QUIZ_QUESTIONS.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Audience Voting Countdown Timer */}
          <div className="flex items-center gap-1.5 bg-[#163352] border border-[#244B73] rounded-lg px-2 py-1">
            <Clock
              className={`w-3.5 h-3.5 shrink-0 ${
                secondsLeft === 0 || timerUrgent
                  ? 'text-[#F87171]'
                  : timerWarn
                    ? 'text-[#FBBF24]'
                    : 'text-[#5CE1D4]'
              }`}
              aria-hidden="true"
            />
            <span
              className={`font-mono text-xs font-bold tabular-nums w-11 text-center ${
                secondsLeft === 0 || timerUrgent
                  ? 'text-[#FCA5A5]'
                  : timerWarn
                    ? 'text-[#FDE68A]'
                    : 'text-white'
              }`}
            >
              {formattedTime}
            </span>

            <button
              type="button"
              onClick={handleToggleTimer}
              aria-label={timerRunning ? 'Pause voting timer' : 'Start voting timer'}
              className="p-1 rounded bg-[#1E446B] hover:bg-[#285B8E] text-white transition-colors cursor-pointer"
            >
              {timerRunning ? (
                <Pause className="w-3 h-3" aria-hidden="true" />
              ) : (
                <Play className="w-3 h-3" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleResetTimer}
              aria-label="Reset voting timer"
              className="p-1 rounded hover:bg-[#1E446B] text-[#BBD3E8] hover:text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
            </button>

            <div className="hidden sm:flex items-center gap-0.5 pl-1 ml-0.5 border-l border-[#244B73]">
              {TIMER_PRESETS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => handleSelectTimerPreset(sec)}
                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded transition-colors cursor-pointer ${
                    timerPreset === sec
                      ? 'bg-[#20A69A] text-white font-bold'
                      : 'text-[#9BBBD6] hover:text-white'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Question Stepper Pills (Q1–Q5) */}
          <div className="flex items-center gap-1">
            {SEMINAR_QUIZ_QUESTIONS.map((q, idx) => {
              const active = idx === questionIndex;
              const done = Boolean(revealedByQuestion[q.id]);
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToQuestion(idx)}
                  className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#20A69A] text-white'
                      : done
                        ? 'bg-[#173A5C] text-[#6EE7B7] hover:bg-[#1E4B75]'
                        : 'bg-[#173352] text-[#BBD3E8] hover:bg-[#1E436B]'
                  }`}
                >
                  Q{q.number}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Slim Live Countdown Progress Strip */}
      <div className="h-1 w-full bg-[#DCEAF6]">
        <div
          className={`h-full transition-all duration-500 ${
            secondsLeft === 0 || timerUrgent
              ? 'bg-[#DC2626]'
              : timerWarn
                ? 'bg-[#D97706]'
                : 'bg-[#20A69A]'
          }`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Main Question & Live Audience Voting Grid */}
      <div className={compact ? 'p-4' : 'p-6'}>
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <h2
            className={`font-bold text-[#0F243C] leading-snug ${
              compact ? 'text-base' : 'text-xl sm:text-2xl'
            }`}
          >
            {question.number}. {question.prompt}
          </h2>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#E6F1FA] border border-[#C8DCED] text-xs font-semibold text-[#0F243C] shrink-0">
            <Users className="w-3.5 h-3.5 text-[#1D70C4]" aria-hidden="true" />
            <span className="font-mono tabular-nums">{totalVotes}</span>
            <span className="text-[#4A6580] font-medium">votes</span>
          </div>
        </div>

        {/* 2×2 Option Voting Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {question.options.map((opt) => {
            const count = votes[opt.key] ?? 0;
            const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
            const isCorrect = opt.key === question.correctKey;

            let cardClass = 'bg-white border-[#C8DCED] hover:border-[#7FB1DE]';
            let badgeClass = 'bg-[#E8F2FA] text-[#0F243C] border-[#BFD6EA]';
            let barClass = 'bg-[#1D70C4]';
            let labelTextClass = 'text-[#0F243C]';

            if (isRevealed) {
              if (isCorrect) {
                cardClass = 'bg-[#ECFDF5] border-[#16A34A] ring-2 ring-[#16A34A]/25';
                badgeClass = 'bg-[#16A34A] text-white border-[#15803D]';
                barClass = 'bg-[#16A34A]';
                labelTextClass = 'text-[#14532D]';
              } else {
                cardClass =
                  count > 0
                    ? 'bg-[#FEF2F2] border-[#DC2626] ring-1 ring-[#DC2626]/20'
                    : 'bg-[#FFF5F5] border-[#F87171]';
                badgeClass = 'bg-[#DC2626] text-white border-[#B91C1C]';
                barClass = 'bg-[#DC2626]';
                labelTextClass = 'text-[#7F1D1D]';
              }
            }

            return (
              <div
                key={opt.key}
                className={`rounded-xl border-2 p-3.5 transition-all duration-300 ${cardClass}`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg border font-mono text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${badgeClass}`}
                    >
                      {opt.key}
                    </span>
                    <span className={`text-sm font-semibold leading-snug ${labelTextClass}`}>
                      {opt.label}
                    </span>
                  </div>

                  {isRevealed &&
                    (isCorrect ? (
                      <CheckCircle2
                        className="w-5 h-5 text-[#16A34A] shrink-0"
                        aria-label="Correct answer"
                      />
                    ) : (
                      <XCircle
                        className="w-5 h-5 text-[#DC2626] shrink-0"
                        aria-label="Incorrect answer"
                      />
                    ))}
                </div>

                {/* Live Audience Vote Count Controls */}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustVotes(opt.key, -1)}
                      disabled={count <= 0}
                      aria-label={`Decrease votes for option ${opt.key}`}
                      className="w-7 h-7 rounded-md border border-[#C8DCED] bg-white hover:bg-[#EAF3FA] text-[#0F243C] flex items-center justify-center disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={String(count)}
                      onFocus={(e) => e.currentTarget.select()}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
                        setOptionVotes(opt.key, digits === '' ? 0 : parseInt(digits, 10));
                      }}
                      aria-label={`Number of votes for option ${opt.key}`}
                      className="w-14 h-7 text-center font-mono text-xs font-bold text-[#0F243C] bg-white border border-[#BFD6EA] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D70C4]"
                    />

                    <button
                      type="button"
                      onClick={() => adjustVotes(opt.key, 1)}
                      aria-label={`Increase votes for option ${opt.key}`}
                      className="w-7 h-7 rounded-md border border-[#C8DCED] bg-white hover:bg-[#EAF3FA] text-[#0F243C] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isRevealed
                        ? isCorrect
                          ? 'text-[#15803D]'
                          : 'text-[#B91C1C]'
                        : 'text-[#4A6580]'
                    }`}
                  >
                    {pct}%
                  </span>
                </div>

                {/* Animated Vote Distribution Bar */}
                <div className="mt-2 h-2 w-full rounded-full bg-[#E2EEF7] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Revealed Answer Feedback Banner + 3D Auto-Focus Inspect Toggle */}
        {isRevealed && (
          <div className="mt-4 rounded-xl border border-[#16A34A] bg-[#ECFDF5] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 animate-popup-enter">
            <div className="flex items-center gap-2 text-sm font-bold text-[#14532D]">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" aria-hidden="true" />
              <span>Answer: {question.answerExplanation}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {totalVotes > 0 && (
                <span
                  className={`text-xs font-semibold font-mono px-2.5 py-1 rounded-md ${
                    correctPct >= 50
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#FEE2E2] text-[#B91C1C]'
                  }`}
                >
                  {correctVotes}/{totalVotes} right ({correctPct}%)
                </span>
              )}

              {!compact && (
                <button
                  type="button"
                  onClick={() => setPeeking3D(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-[#0F243C] hover:bg-[#1D70C4] text-white rounded-md transition-colors cursor-pointer"
                >
                  <Minimize2 className="w-3 h-3" aria-hidden="true" />
                  <span>Inspect 3D Scene</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Action Footer: Reveal Answer, Clear Votes, Previous/Next Question */}
        <div className="mt-5 pt-4 border-t border-[#D6E5F2] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleReveal}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                isRevealed
                  ? 'bg-[#14532D] text-white hover:bg-[#166534]'
                  : 'bg-[#16A34A] text-white hover:bg-[#15803D]'
              }`}
            >
              {isRevealed ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Hide Answer</span>
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reveal Answer</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={resetCurrentQuestion}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#4A6580] bg-white border border-[#C8DCED] hover:text-[#0F243C] hover:bg-[#EAF3FA] rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Votes</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={questionIndex === 0}
              onClick={() => goToQuestion(questionIndex - 1)}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#0F243C] bg-white border border-[#C8DCED] hover:bg-[#EAF3FA] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Prev Q</span>
            </button>
            <button
              type="button"
              disabled={questionIndex === SEMINAR_QUIZ_QUESTIONS.length - 1}
              onClick={() => goToQuestion(questionIndex + 1)}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#1D70C4] hover:bg-[#175B9F] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Next Q</span>
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
