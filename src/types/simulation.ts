export type ViewMode = 'cell' | 'organelle' | 'etc';

export type CellIntroPhase = 'idle' | 'showing-cell' | 'zooming-to-mito';

export type MitoZoomPhase = 'idle' | 'diving-to-cristae';

export type ExperimentMode = 'normal' | 'inhibitor' | 'uncoupler';

export type CellEntityId =
  | 'plasma_membrane'
  | 'cytoplasm'
  | 'nucleus'
  | 'nucleolus'
  | 'rough_er'
  | 'smooth_er'
  | 'golgi_apparatus'
  | 'lysosome'
  | 'peroxisome'
  | 'centrosome'
  | 'ribosomes'
  | 'cytoskeleton'
  | 'cell_mitochondrion';

export type OrganelleEntityId =
  | 'outer_membrane'
  | 'intermembrane_space'
  | 'inner_membrane'
  | 'cristae'
  | 'matrix';

export type ETCEntityId =
  | 'complex_i'
  | 'complex_ii'
  | 'coenzyme_q'
  | 'complex_iii'
  | 'cytochrome_c'
  | 'complex_iv'
  | 'oxygen'
  | 'atp_synthase'
  | 'ant';

export type EntityId = CellEntityId | OrganelleEntityId | ETCEntityId;

export type InhibitorId =
  | 'rotenone'
  | 'amobarbital'
  | 'piericidin_a'
  | 'malonate'
  | 'carboxin'
  | 'antimycin_a'
  | 'bal'
  | 'naphthoquinone'
  | 'cyanide'
  | 'carbon_monoxide'
  | 'azide'
  | 'hydrogen_sulfide'
  | 'oligomycin'
  | 'atractyloside';

export type UncouplerId = 'dnp' | 'dnc' | 'cccp' | 'thermogenin';

export type InhibitorCategory =
  | 'Complex I'
  | 'Complex II'
  | 'Complex III'
  | 'Complex IV'
  | 'Oxidative Phosphorylation';

export interface EntityInfo {
  id: EntityId;
  name: string;
  subtitle: string;
  scope: 'cell' | 'organelle' | 'etc';
  category: string;
  briefNote?: string;
  functionSummary: string;
  normalRole: string;
  protonPumping: string;
  inhibitorActionSummary: string;
  inhibitionConsequence: string;
  cameraFocus?: CameraPreset;
}

export interface InhibitorSpec {
  id: InhibitorId;
  name: string;
  shortFormula?: string;
  category: InhibitorCategory;
  targetEntityId: ETCEntityId;
  targetSiteLabel: string;
  bindingPosition: [number, number, number];
  mechanism: string;
  downstreamConsequence: string;
  clinicalOrLabNote: string;
  cameraFocus: CameraPreset;
}

export interface UncouplerSpec {
  id: UncouplerId;
  name: string;
  fullName: string;
  type: 'Chemical Protonophore' | 'Physiological Uncoupling Protein';
  mechanism: string;
  downstreamConsequence: string;
  physiologicalNote: string;
  cameraFocus: CameraPreset;
}

export type QualitativeTone = 'normal' | 'warning' | 'blocked' | 'elevated';

export interface QualitativeIndicator {
  label: string;
  status: string;
  level: number; // 0..1 qualitative bar fill only (no fabricated numeric unit)
  tone: QualitativeTone;
}

export interface SimulationMetrics {
  // Normalized flow multipliers driving 3D animations
  complexIFlow: number;
  complexIIFlow: number;
  coqToIIIFlow: number;
  iiiToIVFlow: number;
  o2ReductionFlow: number;
  pumpI: number;
  pumpIII: number;
  pumpIV: number;
  imsGradient: number; // 0.08..1.0 controls H+ accumulation density in IMS
  atpSynthaseFlow: number;
  antFlow: number;
  protonLeak: number; // 0 or 1
  heatOutput: number; // 0 or 1
  blockedTarget: ETCEntityId | null;
  // Qualitative readouts for UI (no invented measurements)
  indicators: {
    electronFlow: QualitativeIndicator;
    protonGradient: QualitativeIndicator;
    oxygenConsumption: QualitativeIndicator;
    atpProduction: QualitativeIndicator;
  };
}

export interface CameraPreset {
  position: [number, number, number];
  target: [number, number, number];
}

export interface GuidedStage {
  id: string;
  stepNumber: number;
  title: string;
  subtitle: string;
  talkingPoint: string;
  keyTakeaway: string;
  viewMode: ViewMode;
  experimentMode: ExperimentMode;
  inhibitorId: InhibitorId | null;
  uncouplerId: UncouplerId | null;
  selectedEntityId: EntityId | null;
  camera: CameraPreset;
  isQuizStage?: boolean;
  quickActions?: Array<{
    label: string;
    experimentMode: ExperimentMode;
    inhibitorId?: InhibitorId | null;
    uncouplerId?: UncouplerId | null;
  }>;
}

export type QuizOptionKey = 'A' | 'B' | 'C' | 'D';

export interface SeminarQuizOption {
  key: QuizOptionKey;
  label: string;
}

export interface SeminarQuizQuestion {
  id: string;
  number: number;
  prompt: string;
  options: SeminarQuizOption[];
  correctKey: QuizOptionKey;
  answerExplanation: string;
}
