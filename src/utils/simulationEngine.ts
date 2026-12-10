import { INHIBITORS } from '../data/biochemistry';
import type {
  ExperimentMode,
  InhibitorId,
  SimulationMetrics,
  UncouplerId,
} from '../types/simulation';

export function computeSimulationMetrics(
  mode: ExperimentMode,
  inhibitorId: InhibitorId | null,
  uncouplerId: UncouplerId | null,
): SimulationMetrics {
  // Uncoupling Mode
  if (mode === 'uncoupler' && uncouplerId) {
    return {
      complexIFlow: 1.75,
      complexIIFlow: 1.65,
      coqToIIIFlow: 1.75,
      iiiToIVFlow: 1.75,
      o2ReductionFlow: 1.75,
      pumpI: 1.7,
      pumpIII: 1.7,
      pumpIV: 1.7,
      imsGradient: 0.18,
      atpSynthaseFlow: 0.12,
      antFlow: 0.12,
      protonLeak: 1.0,
      heatOutput: 1.0,
      blockedTarget: null,
      indicators: {
        electronFlow: {
          label: 'Electron Flow',
          status: 'Accelerated',
          level: 0.96,
          tone: 'elevated',
        },
        protonGradient: {
          label: 'Proton Gradient',
          status: 'Dissipated (Leak)',
          level: 0.16,
          tone: 'blocked',
        },
        oxygenConsumption: {
          label: 'O₂ Consumption',
          status: 'Elevated',
          level: 0.96,
          tone: 'elevated',
        },
        atpProduction: {
          label: 'ATP Production',
          status: 'Severely Reduced',
          level: 0.14,
          tone: 'blocked',
        },
      },
    };
  }

  // Inhibitor Mode
  if (mode === 'inhibitor' && inhibitorId) {
    const spec = INHIBITORS[inhibitorId];
    switch (spec.targetEntityId) {
      case 'complex_i':
        return {
          complexIFlow: 0.0,
          complexIIFlow: 0.9,
          coqToIIIFlow: 0.44,
          iiiToIVFlow: 0.44,
          o2ReductionFlow: 0.44,
          pumpI: 0.0,
          pumpIII: 0.44,
          pumpIV: 0.44,
          imsGradient: 0.4,
          atpSynthaseFlow: 0.4,
          antFlow: 0.4,
          protonLeak: 0.0,
          heatOutput: 0.0,
          blockedTarget: 'complex_i',
          indicators: {
            electronFlow: {
              label: 'Electron Flow',
              status: 'Blocked at CI (CII Bypass)',
              level: 0.42,
              tone: 'warning',
            },
            protonGradient: {
              label: 'Proton Gradient',
              status: 'Reduced',
              level: 0.4,
              tone: 'warning',
            },
            oxygenConsumption: {
              label: 'O₂ Consumption',
              status: 'Reduced',
              level: 0.42,
              tone: 'warning',
            },
            atpProduction: {
              label: 'ATP Production',
              status: 'Reduced',
              level: 0.38,
              tone: 'warning',
            },
          },
        };

      case 'complex_ii':
        return {
          complexIFlow: 1.0,
          complexIIFlow: 0.0,
          coqToIIIFlow: 0.72,
          iiiToIVFlow: 0.72,
          o2ReductionFlow: 0.72,
          pumpI: 1.0,
          pumpIII: 0.72,
          pumpIV: 0.72,
          imsGradient: 0.64,
          atpSynthaseFlow: 0.68,
          antFlow: 0.68,
          protonLeak: 0.0,
          heatOutput: 0.0,
          blockedTarget: 'complex_ii',
          indicators: {
            electronFlow: {
              label: 'Electron Flow',
              status: 'Blocked at CII (CI Active)',
              level: 0.68,
              tone: 'warning',
            },
            protonGradient: {
              label: 'Proton Gradient',
              status: 'Slightly Reduced',
              level: 0.64,
              tone: 'normal',
            },
            oxygenConsumption: {
              label: 'O₂ Consumption',
              status: 'Slightly Reduced',
              level: 0.68,
              tone: 'warning',
            },
            atpProduction: {
              label: 'ATP Production',
              status: 'Slightly Reduced',
              level: 0.66,
              tone: 'warning',
            },
          },
        };

      case 'complex_iii':
        return {
          complexIFlow: 0.0,
          complexIIFlow: 0.0,
          coqToIIIFlow: 0.0,
          iiiToIVFlow: 0.0,
          o2ReductionFlow: 0.0,
          pumpI: 0.0,
          pumpIII: 0.0,
          pumpIV: 0.0,
          imsGradient: 0.1,
          atpSynthaseFlow: 0.0,
          antFlow: 0.0,
          protonLeak: 0.0,
          heatOutput: 0.0,
          blockedTarget: 'complex_iii',
          indicators: {
            electronFlow: {
              label: 'Electron Flow',
              status: 'Halted at Complex III',
              level: 0.04,
              tone: 'blocked',
            },
            protonGradient: {
              label: 'Proton Gradient',
              status: 'Depleted',
              level: 0.1,
              tone: 'blocked',
            },
            oxygenConsumption: {
              label: 'O₂ Consumption',
              status: 'Halted',
              level: 0.04,
              tone: 'blocked',
            },
            atpProduction: {
              label: 'ATP Production',
              status: 'Halted',
              level: 0.04,
              tone: 'blocked',
            },
          },
        };

      case 'complex_iv':
        return {
          complexIFlow: 0.0,
          complexIIFlow: 0.0,
          coqToIIIFlow: 0.0,
          iiiToIVFlow: 0.0,
          o2ReductionFlow: 0.0,
          pumpI: 0.0,
          pumpIII: 0.0,
          pumpIV: 0.0,
          imsGradient: 0.08,
          atpSynthaseFlow: 0.0,
          antFlow: 0.0,
          protonLeak: 0.0,
          heatOutput: 0.0,
          blockedTarget: 'complex_iv',
          indicators: {
            electronFlow: {
              label: 'Electron Flow',
              status: 'Arrested (Terminal Block)',
              level: 0.03,
              tone: 'blocked',
            },
            protonGradient: {
              label: 'Proton Gradient',
              status: 'Depleted',
              level: 0.08,
              tone: 'blocked',
            },
            oxygenConsumption: {
              label: 'O₂ Consumption',
              status: 'Halted',
              level: 0.03,
              tone: 'blocked',
            },
            atpProduction: {
              label: 'ATP Production',
              status: 'Halted',
              level: 0.03,
              tone: 'blocked',
            },
          },
        };

      case 'atp_synthase':
        return {
          complexIFlow: 0.14,
          complexIIFlow: 0.14,
          coqToIIIFlow: 0.14,
          iiiToIVFlow: 0.14,
          o2ReductionFlow: 0.14,
          pumpI: 0.12,
          pumpIII: 0.12,
          pumpIV: 0.12,
          imsGradient: 1.0,
          atpSynthaseFlow: 0.0,
          antFlow: 0.06,
          protonLeak: 0.0,
          heatOutput: 0.0,
          blockedTarget: 'atp_synthase',
          indicators: {
            electronFlow: {
              label: 'Electron Flow',
              status: 'Stalled (Back-pressure)',
              level: 0.15,
              tone: 'warning',
            },
            protonGradient: {
              label: 'Proton Gradient',
              status: 'Elevated (High Δp)',
              level: 0.98,
              tone: 'elevated',
            },
            oxygenConsumption: {
              label: 'O₂ Consumption',
              status: 'Markedly Reduced',
              level: 0.15,
              tone: 'warning',
            },
            atpProduction: {
              label: 'ATP Production',
              status: 'Halted (F₀ Blocked)',
              level: 0.03,
              tone: 'blocked',
            },
          },
        };

      case 'ant':
        return {
          complexIFlow: 0.18,
          complexIIFlow: 0.18,
          coqToIIIFlow: 0.18,
          iiiToIVFlow: 0.18,
          o2ReductionFlow: 0.18,
          pumpI: 0.15,
          pumpIII: 0.15,
          pumpIV: 0.15,
          imsGradient: 0.94,
          atpSynthaseFlow: 0.05,
          antFlow: 0.0,
          protonLeak: 0.0,
          heatOutput: 0.0,
          blockedTarget: 'ant',
          indicators: {
            electronFlow: {
              label: 'Electron Flow',
              status: 'Stalled (ADP Depleted)',
              level: 0.18,
              tone: 'warning',
            },
            protonGradient: {
              label: 'Proton Gradient',
              status: 'Elevated (High Δp)',
              level: 0.94,
              tone: 'elevated',
            },
            oxygenConsumption: {
              label: 'O₂ Consumption',
              status: 'Markedly Reduced',
              level: 0.18,
              tone: 'warning',
            },
            atpProduction: {
              label: 'ATP Production',
              status: 'Halted (No ADP Import)',
              level: 0.05,
              tone: 'blocked',
            },
          },
        };
    }
  }

  // Normal Respiration
  return {
    complexIFlow: 1.0,
    complexIIFlow: 1.0,
    coqToIIIFlow: 1.0,
    iiiToIVFlow: 1.0,
    o2ReductionFlow: 1.0,
    pumpI: 1.0,
    pumpIII: 1.0,
    pumpIV: 1.0,
    imsGradient: 0.72,
    atpSynthaseFlow: 1.0,
    antFlow: 1.0,
    protonLeak: 0.0,
    heatOutput: 0.0,
    blockedTarget: null,
    indicators: {
      electronFlow: {
        label: 'Electron Flow',
        status: 'Normal',
        level: 0.72,
        tone: 'normal',
      },
      protonGradient: {
        label: 'Proton Gradient',
        status: 'Maintained',
        level: 0.72,
        tone: 'normal',
      },
      oxygenConsumption: {
        label: 'O₂ Consumption',
        status: 'Normal',
        level: 0.72,
        tone: 'normal',
      },
      atpProduction: {
        label: 'ATP Production',
        status: 'Active',
        level: 0.76,
        tone: 'normal',
      },
    },
  };
}

let cachedSoftwareGl: boolean | null = null;

export function isSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const renderer = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}
