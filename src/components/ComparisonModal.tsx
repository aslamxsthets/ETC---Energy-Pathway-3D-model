import { ArrowRight, Flame, ShieldAlert, X } from 'lucide-react';
import type { ExperimentMode, InhibitorId, UncouplerId } from '../types/simulation';

interface ComparisonModalProps {
  onClose: () => void;
  onLaunchDemo: (
    mode: ExperimentMode,
    inhibitorId: InhibitorId | null,
    uncouplerId: UncouplerId | null,
  ) => void;
}

interface ComparisonRow {
  metric: string;
  normal: string;
  etcInhibitor: string;
  oxPhosInhibitor: string;
  uncoupler: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    metric: 'Primary Site of Action',
    normal: 'Coupled Complexes I–IV & ATP Synthase',
    etcInhibitor: 'Complex I, II, III, or IV',
    oxPhosInhibitor: 'ATP Synthase (F₀) or ANT Translocase',
    uncoupler: 'Inner Mitochondrial Membrane (H⁺ leak)',
  },
  {
    metric: 'Representative Agents',
    normal: 'Physiological NADH / FADH₂ + O₂ + ADP',
    etcInhibitor: 'Rotenone, Malonate, Antimycin A, Cyanide, CO',
    oxPhosInhibitor: 'Oligomycin (F₀), Atractyloside (ANT)',
    uncoupler: 'DNP, DNC, CCCP, Thermogenin (UCP1)',
  },
  {
    metric: 'Electron Transport Flow',
    normal: 'Steady physiological flow',
    etcInhibitor: 'Blocked / Halted (partial bypass if CI/CII only)',
    oxPhosInhibitor: 'Secondarily slowed by H⁺ back-pressure',
    uncoupler: 'Continues & Accelerates (unrestrained)',
  },
  {
    metric: 'Proton Gradient (Δp)',
    normal: 'Maintained across inner membrane',
    etcInhibitor: 'Collapses / Diminished',
    oxPhosInhibitor: 'Elevated (Extreme back-pressure)',
    uncoupler: 'Dissipated / Collapsed via H⁺ leakage',
  },
  {
    metric: 'O₂ Consumption',
    normal: 'Steady aerobic uptake',
    etcInhibitor: 'Sharply reduced or Arrested',
    oxPhosInhibitor: 'Markedly reduced (coupled stall)',
    uncoupler: 'Elevated / Maximal respiratory rate',
  },
  {
    metric: 'ATP Synthesis',
    normal: 'Active chemiosmotic yield',
    etcInhibitor: 'Severely reduced or Halted',
    oxPhosInhibitor: 'Halted directly at Complex V',
    uncoupler: 'Strongly reduced (uncoupled)',
  },
  {
    metric: 'Thermal Energy (Heat)',
    normal: 'Baseline metabolic heat',
    etcInhibitor: 'Reduced',
    oxPhosInhibitor: 'Low',
    uncoupler: 'High — free energy released as heat',
  },
  {
    metric: 'DNP Rescue Test',
    normal: 'Accelerates O₂ uptake',
    etcInhibitor: 'Does NOT restore O₂ uptake (chain blocked)',
    oxPhosInhibitor: 'Restores O₂ uptake (relieves Δp back-pressure)',
    uncoupler: 'Already uncoupled',
  },
];

/**
 * Clean scientific side-by-side comparison overlay contrasting Normal Respiration,
 * ETC Inhibitors, Oxidative Phosphorylation Inhibitors, and Uncouplers, with
 * one-click live 3D simulation demos.
 */
export function ComparisonModal({ onClose, onLaunchDemo }: ComparisonModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Inhibitors versus Uncouplers comparison"
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F243C]/45 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] bg-[#F8FBFF] border border-[#BFD6EA] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-popup-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0F243C] text-white px-6 py-4 flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#5CE1D4] font-semibold">
              Bioenergetic Comparison Matrix
            </div>
            <h2 className="text-lg font-bold tracking-tight mt-0.5">
              ETC Inhibitors vs. OxPhos Blockers vs. Uncouplers
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison overlay"
            className="p-2 rounded-lg text-[#BBD3E8] hover:text-white hover:bg-[#1A395A] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Comparison Table */}
        <div className="flex-1 overflow-auto sci-scroll p-5">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-[#C8DCED]">
                  <th className="py-2.5 px-3 font-semibold text-[#4A6580] w-[17%]">Parameter</th>
                  <th className="py-2.5 px-3 font-bold text-[#137A70] bg-[#ECFDF9] rounded-tl-lg w-[18%]">
                    Normal Coupled
                  </th>
                  <th className="py-2.5 px-3 font-bold text-[#B94A54] bg-[#FDF2F3] w-[22%]">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ETC Inhibitors
                    </span>
                  </th>
                  <th className="py-2.5 px-3 font-bold text-[#9A5B14] bg-[#FEF8EC] w-[21%]">
                    OxPhos Blockers
                  </th>
                  <th className="py-2.5 px-3 font-bold text-[#B8572B] bg-[#FDF5EF] rounded-tr-lg w-[22%]">
                    <span className="inline-flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Uncouplers
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCEAF6]">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.metric} className="hover:bg-[#EFF6FC]/60 transition-colors">
                    <td className="py-2.5 px-3 font-semibold text-[#0F243C] align-top">
                      {row.metric}
                    </td>
                    <td className="py-2.5 px-3 text-[#1F4B47] bg-[#F5FEFC] align-top leading-relaxed">
                      {row.normal}
                    </td>
                    <td className="py-2.5 px-3 text-[#6E2A31] bg-[#FFF9FA] align-top leading-relaxed">
                      {row.etcInhibitor}
                    </td>
                    <td className="py-2.5 px-3 text-[#6B4112] bg-[#FFFCF5] align-top leading-relaxed">
                      {row.oxPhosInhibitor}
                    </td>
                    <td className="py-2.5 px-3 text-[#703418] bg-[#FFF9F5] align-top leading-relaxed">
                      {row.uncoupler}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* One-Click Live 3D Demonstrations */}
          <div className="mt-5 pt-4 border-t border-[#D6E5F2] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#4A6580]">
              Jump straight to live 3D demonstration:
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onLaunchDemo('normal', null, null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#139C8F] text-white hover:bg-[#0F8075] transition-colors cursor-pointer"
              >
                <span>Normal Flow</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchDemo('inhibitor', 'cyanide', null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#DB6872] text-white hover:bg-[#C2535D] transition-colors cursor-pointer"
              >
                <span>Demo Cyanide (CIV)</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchDemo('inhibitor', 'oligomycin', null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#C98524] text-white hover:bg-[#AD701B] transition-colors cursor-pointer"
              >
                <span>Demo Oligomycin (F₀)</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onLaunchDemo('uncoupler', null, 'dnp')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#B8572B] text-white hover:bg-[#9C4620] transition-colors cursor-pointer"
              >
                <span>Demo DNP Uncoupler</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
