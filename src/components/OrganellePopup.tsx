import { ArrowRight, X } from 'lucide-react';
import type { EntityInfo } from '../types/simulation';

interface OrganellePopupProps {
  entity: EntityInfo;
  onClose: () => void;
  onZoomToMitochondrion?: () => void;
  onEnterETC?: () => void;
}

/**
 * Clean, dismissible brief scientific note pop-up triggered whenever a user clicks
 * an organelle or structure label inside the 3D Animal Cell (or Mitochondrion).
 */
export function OrganellePopup({
  entity,
  onClose,
  onZoomToMitochondrion,
  onEnterETC,
}: OrganellePopupProps) {
  return (
    <div
      role="dialog"
      aria-label={`${entity.name} brief note`}
      className="pointer-events-auto w-[310px] max-w-[92vw] bg-[#F7FBFF] border border-[#BBD4E8] rounded-xl sm:rounded-lg p-3.5 sm:p-4 shadow-lg sm:shadow-md"
    >
      <div className="flex items-start justify-between gap-2.5 sm:gap-3">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-[#1D70C4] truncate">
            {entity.subtitle}
          </div>
          <h3 className="text-[14px] sm:text-[15px] font-bold text-[#0F243C] leading-snug mt-0.5">
            {entity.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close note"
          className="p-2 -m-1 text-[#64748B] hover:text-[#14263D] hover:bg-[#EAF3FA] rounded-lg transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <p className="mt-2.5 text-xs text-[#334155] leading-relaxed">
        {entity.briefNote ?? entity.functionSummary}
      </p>

      <div className="mt-2.5 pt-2.5 border-t border-[#E2E8F0] text-[11px] text-[#475569] leading-relaxed">
        <span className="font-semibold text-[#14263D]">Bioenergetic link: </span>
        {entity.normalRole}
      </div>

      {entity.id === 'cell_mitochondrion' && onZoomToMitochondrion && (
        <button
          type="button"
          onClick={onZoomToMitochondrion}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#2878C8] hover:bg-[#1E62A8] rounded-md transition-colors cursor-pointer"
        >
          <span>Zoom into Mitochondrion</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}

      {(entity.id === 'inner_membrane' || entity.id === 'cristae') && onEnterETC && (
        <button
          type="button"
          onClick={onEnterETC}
          className="mt-3 w-full inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-white bg-[#20A69A] hover:bg-[#198C81] rounded-md transition-colors cursor-pointer"
        >
          <span>Zoom into ETC Membrane</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
