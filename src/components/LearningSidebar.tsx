import { ArrowRight, Flame, RotateCcw, ShieldAlert, Table2, X } from 'lucide-react';
import {
  ENTITY_CATALOG,
  INHIBITOR_CATEGORIES,
  INHIBITORS,
  UNCOUPLERS,
} from '../data/biochemistry';
import type {
  EntityId,
  ExperimentMode,
  InhibitorId,
  UncouplerId,
  ViewMode,
} from '../types/simulation';

interface LearningSidebarProps {
  viewMode: ViewMode;
  experimentMode: ExperimentMode;
  activeInhibitorId: InhibitorId | null;
  activeUncouplerId: UncouplerId | null;
  selectedEntityId: EntityId | null;
  onChangeExperimentMode: (mode: ExperimentMode) => void;
  onSelectInhibitor: (id: InhibitorId) => void;
  onSelectUncoupler: (id: UncouplerId) => void;
  onResetExperiment: () => void;
  onZoomToMitochondrion: () => void;
  onEnterETC: () => void;
  onSelectEntity: (id: EntityId) => void;
  onOpenComparison: () => void;
  onClose?: () => void;
}

export function LearningSidebar({
  viewMode,
  experimentMode,
  activeInhibitorId,
  activeUncouplerId,
  selectedEntityId,
  onChangeExperimentMode,
  onSelectInhibitor,
  onSelectUncoupler,
  onResetExperiment,
  onZoomToMitochondrion,
  onEnterETC,
  onSelectEntity,
  onOpenComparison,
  onClose,
}: LearningSidebarProps) {
  const activeInhibitor =
    experimentMode === 'inhibitor' && activeInhibitorId ? INHIBITORS[activeInhibitorId] : null;
  const activeUncoupler =
    experimentMode === 'uncoupler' && activeUncouplerId ? UNCOUPLERS[activeUncouplerId] : null;
  const selectedEntity = selectedEntityId ? ENTITY_CATALOG[selectedEntityId] : null;

  const inhibitorsByCategory = INHIBITOR_CATEGORIES.map((category) => ({
    category,
    items: Object.values(INHIBITORS).filter((item) => item.category === category),
  }));

  return (
    <>
      {/* Tap-to-dismiss backdrop on mobile & portrait tablet (< lg) */}
      {onClose && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="lg:hidden fixed inset-0 z-30 bg-[#0F243C]/35"
        />
      )}

      <aside
        aria-label="Experiment controls and biochemistry inspector"
        className="fixed inset-x-0 bottom-0 z-40 h-[76dvh] max-h-[82dvh] rounded-t-2xl shadow-2xl border-t border-[#BFD6EA] bg-[#F7FBFF] flex flex-col min-h-0 lg:static lg:z-20 lg:w-[356px] xl:w-[372px] lg:h-full lg:max-h-none lg:rounded-none lg:shadow-none lg:border-t-0 lg:border-l lg:border-[#C8DCED] shrink-0"
      >
        {/* Mobile & Portrait Tablet Bottom-Sheet Grab Handle + Header */}
        <div className="lg:hidden shrink-0 border-b border-[#D6E5F2] px-4 pt-2.5 pb-2">
          <div className="w-10 h-1 rounded-full bg-[#BFD6EA] mx-auto mb-2" aria-hidden="true" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#0F243C]">
              Experiments & Biochemistry Guide
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close experiments panel"
                className="inline-flex items-center justify-center w-9 h-9 -mr-1.5 rounded-lg text-[#4A6580] hover:text-[#0F243C] hover:bg-[#EAF3FA] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sci-scroll divide-y divide-[#D6E5F2] pb-safe lg:pb-0">
        {/* ============================================================
            SECTION 1: EXPERIMENT MODE & COMPOUND SELECTOR
        ============================================================ */}
        <section className="p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[13px] font-semibold text-[#0F243C]">Simulation Mode</h2>
            {(activeInhibitor || activeUncoupler) && (
              <button
                type="button"
                onClick={onResetExperiment}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B94A54] hover:text-[#96363F] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset Experiment</span>
              </button>
            )}
          </div>

          {/* Interactive Mode Segmented Switch */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-[#E5EFF8] rounded-md mb-4">
            <button
              type="button"
              onClick={() => onChangeExperimentMode('normal')}
              className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                experimentMode === 'normal'
                  ? 'bg-white text-[#14263D] shadow-xs font-semibold'
                  : 'text-[#64748B] hover:text-[#14263D]'
              }`}
            >
              Normal
            </button>
            <button
              type="button"
              onClick={() => onChangeExperimentMode('inhibitor')}
              className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                experimentMode === 'inhibitor'
                  ? 'bg-white text-[#B94A54] shadow-xs font-semibold'
                  : 'text-[#64748B] hover:text-[#14263D]'
              }`}
            >
              Inhibitors
            </button>
            <button
              type="button"
              onClick={() => onChangeExperimentMode('uncoupler')}
              className={`py-1.5 px-2 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                experimentMode === 'uncoupler'
                  ? 'bg-white text-[#B8572B] shadow-xs font-semibold'
                  : 'text-[#64748B] hover:text-[#14263D]'
              }`}
            >
              Uncoupling
            </button>
          </div>

          {/* Mode A: Normal Respiration Summary */}
          {experimentMode === 'normal' && (
            <div className="space-y-3 text-[13px] text-[#334155] leading-relaxed">
              <p>
                Coupled aerobic respiration transfers electrons down the inner mitochondrial
                membrane while Complexes <strong className="text-[#14263D]">I, III, and IV</strong>{' '}
                pump protons into the intermembrane space.
              </p>
              <div className="font-mono text-[11px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-2.5 text-[#14263D] space-y-1">
                <div>NADH → Complex I → CoQ</div>
                <div>Succinate/FADH₂ → Complex II → CoQ</div>
                <div>CoQ → Complex III → Cyt c → Complex IV → O₂</div>
              </div>
              <p className="text-xs text-[#64748B]">
                Complex II transfers electrons to CoQ without pumping protons. ATP Synthase
                harnesses the resulting proton gradient to form ATP from ADP + Pᵢ.
              </p>
              {viewMode === 'cell' && (
                <button
                  type="button"
                  onClick={onZoomToMitochondrion}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#2878C8] hover:bg-[#1E62A8] rounded-md transition-colors cursor-pointer"
                >
                  <span>Zoom into Mitochondrion</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {viewMode === 'organelle' && (
                <button
                  type="button"
                  onClick={onEnterETC}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#2878C8] hover:bg-[#1E62A8] rounded-md transition-colors cursor-pointer"
                >
                  <span>Magnify Inner Membrane ETC</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Mode B: Live Inhibitor Selector (All 14 Compounds) */}
          {experimentMode === 'inhibitor' && (
            <div className="space-y-4">
              {activeInhibitor && (
                <div className="p-3.5 bg-[#FDF6F6] border border-[#F2CFD3] rounded-md space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 text-[#B94A54] text-xs font-semibold">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Active Inhibitor · {activeInhibitor.category}</span>
                      </div>
                      <h3 className="text-[15px] font-bold text-[#14263D] mt-0.5">
                        {activeInhibitor.name}
                        {activeInhibitor.shortFormula && (
                          <span className="ml-1.5 font-mono text-xs font-medium text-[#64748B]">
                            ({activeInhibitor.shortFormula})
                          </span>
                        )}
                      </h3>
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-[#475569]">
                    Site: {activeInhibitor.targetSiteLabel}
                  </div>
                  <p className="text-xs text-[#14263D] leading-relaxed">
                    {activeInhibitor.mechanism}
                  </p>
                  <div className="pt-1.5 border-t border-[#F2CFD3] text-xs text-[#334155] leading-relaxed">
                    <span className="font-semibold text-[#14263D]">Downstream effect: </span>
                    {activeInhibitor.downstreamConsequence}
                  </div>
                  <button
                    type="button"
                    onClick={onResetExperiment}
                    className="w-full mt-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold text-[#B94A54] bg-white border border-[#DB6872] hover:bg-[#FDF2F3] rounded-md transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Experiment</span>
                  </button>
                </div>
              )}

              <div className="space-y-3">
                {inhibitorsByCategory.map(({ category, items }) => (
                  <div key={category}>
                    <div className="text-[11px] font-semibold text-[#64748B] mb-1.5">
                      {category}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {items.map((item) => {
                        const isSelected = activeInhibitorId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectInhibitor(item.id)}
                            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                              isSelected
                                ? 'bg-[#DB6872] text-white border-[#C5535D]'
                                : 'bg-white text-[#14263D] border-[#E2E8F0] hover:border-[#2878C8] hover:text-[#2878C8]'
                            }`}
                          >
                            {item.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mode C: Uncoupling Selector (All 4 Uncouplers) */}
          {experimentMode === 'uncoupler' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {Object.values(UNCOUPLERS).map((u) => {
                  const isSelected = activeUncouplerId === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => onSelectUncoupler(u.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'bg-[#B8572B] text-white border-[#9A441E]'
                          : 'bg-white text-[#14263D] border-[#E2E8F0] hover:border-[#B8572B] hover:text-[#B8572B]'
                      }`}
                    >
                      {u.name}
                    </button>
                  );
                })}
              </div>

              {activeUncoupler && (
                <div className="p-3.5 bg-[#FDF8F4] border border-[#EED3C2] rounded-md space-y-2">
                  <div className="flex items-center gap-1.5 text-[#B8572B] text-xs font-semibold">
                    <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{activeUncoupler.type}</span>
                  </div>
                  <h3 className="text-[15px] font-bold text-[#14263D]">
                    {activeUncoupler.name}{' '}
                    <span className="text-xs font-normal text-[#64748B]">
                      — {activeUncoupler.fullName}
                    </span>
                  </h3>
                  <p className="text-xs text-[#14263D] leading-relaxed">
                    {activeUncoupler.mechanism}
                  </p>
                  <div className="pt-1.5 border-t border-[#EED3C2] text-xs text-[#334155] leading-relaxed">
                    <span className="font-semibold text-[#14263D]">Bioenergetic result: </span>
                    {activeUncoupler.downstreamConsequence}
                  </div>
                  <div className="text-[11px] text-[#64748B] leading-relaxed">
                    {activeUncoupler.physiologicalNote}
                  </div>
                  <button
                    type="button"
                    onClick={onResetExperiment}
                    className="w-full mt-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold text-[#B8572B] bg-white border border-[#D97B48] hover:bg-[#FDF8F4] rounded-md transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Experiment</span>
                  </button>
                </div>
              )}

              {/* Contrast box: Uncoupling vs Inhibition */}
              <div className="text-xs text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-3 space-y-1.5">
                <div className="font-semibold text-[#14263D]">
                  Uncoupling vs. ETC Inhibition
                </div>
                <p className="leading-relaxed">
                  <strong className="text-[#14263D]">ETC Inhibitors</strong> block electron flow
                  and reduce O₂ consumption.{' '}
                  <strong className="text-[#14263D]">Uncouplers</strong> leave electron flow intact
                  — even accelerating it — while collapsing the proton gradient into heat.
                </p>
              </div>
            </div>
          )}

          {/* Side-by-Side Comparison Matrix Trigger */}
          <button
            type="button"
            onClick={onOpenComparison}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-[#0F243C] bg-[#EAF3FA] hover:bg-[#DCEBF7] border border-[#BFD6EA] rounded-md transition-colors cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5 text-[#1D70C4]" aria-hidden="true" />
            <span>Compare: Inhibitors vs. Uncouplers</span>
          </button>
        </section>

        {/* ============================================================
            SECTION 2: CONTEXTUAL LEARNING INSPECTOR
        ============================================================ */}
        <section className="p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[13px] font-semibold text-[#14263D]">Structure & Complex Guide</h2>
            <span className="text-[11px] text-[#64748B]">
              {viewMode === 'cell'
                ? 'Animal Cell'
                : viewMode === 'organelle'
                  ? 'Organelle View'
                  : 'ETC Membrane'}
            </span>
          </div>

          {selectedEntity ? (
            <div className="space-y-3">
              <div>
                <div className="text-[11px] text-[#2878C8] font-medium">
                  {selectedEntity.category} · {selectedEntity.subtitle}
                </div>
                <h3 className="text-[15px] font-bold text-[#14263D] mt-0.5 leading-snug">
                  {selectedEntity.name}
                </h3>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed">
                <div>
                  <div className="font-semibold text-[#14263D] mb-0.5">Function</div>
                  <p className="text-[#334155]">{selectedEntity.functionSummary}</p>
                </div>

                <div>
                  <div className="font-semibold text-[#14263D] mb-0.5">Normal Role in ETC</div>
                  <p className="text-[#334155]">{selectedEntity.normalRole}</p>
                </div>

                <div className="py-2 px-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md font-mono text-[11px] text-[#14263D]">
                  H⁺ Transport: {selectedEntity.protonPumping}
                </div>

                <div>
                  <div className="font-semibold text-[#14263D] mb-0.5">
                    Inhibitor / Uncoupler Action
                  </div>
                  <p className="text-[#334155]">{selectedEntity.inhibitorActionSummary}</p>
                </div>

                <div>
                  <div className="font-semibold text-[#14263D] mb-0.5">Result of Inhibition</div>
                  <p className="text-[#334155]">{selectedEntity.inhibitionConsequence}</p>
                </div>
              </div>

              {selectedEntity.id === 'cell_mitochondrion' && (
                <button
                  type="button"
                  onClick={onZoomToMitochondrion}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#20A69A] hover:bg-[#198C81] rounded-md transition-colors cursor-pointer"
                >
                  <span>Zoom into Mitochondrion</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}

              {selectedEntity.scope === 'organelle' &&
                (selectedEntity.id === 'inner_membrane' || selectedEntity.id === 'cristae') && (
                  <button
                    type="button"
                    onClick={onEnterETC}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#20A69A] hover:bg-[#198C81] rounded-md transition-colors cursor-pointer"
                  >
                    <span>Zoom into Electron Transport Chain</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
            </div>
          ) : (
            <p className="text-xs text-[#64748B] leading-relaxed">
              Click any 3D structure or protein complex in the viewport to inspect its biochemical
              function, proton-pumping stoichiometry, and inhibitor pharmacology.
            </p>
          )}

          {/* Quick Complex Jump List */}
          <div className="mt-4 pt-3.5 border-t border-[#E2E8F0]">
            <div className="text-[11px] font-semibold text-[#64748B] mb-2">
              Quick Inspect (
              {viewMode === 'cell'
                ? 'Cell Organelles'
                : viewMode === 'organelle'
                  ? 'Compartments'
                  : 'Complexes'}
              )
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(viewMode === 'cell'
                ? ([
                    'plasma_membrane',
                    'cytoplasm',
                    'nucleus',
                    'nucleolus',
                    'rough_er',
                    'smooth_er',
                    'golgi_apparatus',
                    'lysosome',
                    'peroxisome',
                    'centrosome',
                    'ribosomes',
                    'cytoskeleton',
                    'cell_mitochondrion',
                  ] as EntityId[])
                : viewMode === 'organelle'
                  ? ([
                      'outer_membrane',
                      'intermembrane_space',
                      'inner_membrane',
                      'cristae',
                      'matrix',
                    ] as EntityId[])
                  : ([
                      'complex_i',
                      'complex_ii',
                      'coenzyme_q',
                      'complex_iii',
                      'cytochrome_c',
                      'complex_iv',
                      'oxygen',
                      'atp_synthase',
                      'ant',
                    ] as EntityId[])
              ).map((id) => {
                const info = ENTITY_CATALOG[id];
                const shortLabel = info.name
                  .split(' — ')[0]
                  .replace('Mitochondrial ', '')
                  .replace(' (Target Organelle)', '');
                const active = selectedEntityId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelectEntity(id)}
                    className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#14263D] text-white border-[#14263D]'
                        : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:border-[#2878C8] hover:text-[#2878C8]'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
        </div>
      </aside>
    </>
  );
}
