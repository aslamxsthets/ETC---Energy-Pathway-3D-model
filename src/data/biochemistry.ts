import type {
  CameraPreset,
  EntityId,
  EntityInfo,
  GuidedStage,
  InhibitorCategory,
  InhibitorId,
  InhibitorSpec,
  UncouplerId,
  UncouplerSpec,
} from '../types/simulation';

export const DEFAULT_CELL_CAMERA: CameraPreset = {
  position: [0.8, 6.2, 15.8],
  target: [0, 0, 0],
};

export const HERO_MITO_IN_CELL_POS: [number, number, number] = [2.45, 0.42, 1.55];

export const HERO_MITO_ZOOM_CAMERA: CameraPreset = {
  position: [3.35, 1.35, 3.25],
  target: [2.45, 0.42, 1.55],
};

export const DEFAULT_ORGANELLE_CAMERA: CameraPreset = {
  position: [0.6, 5.4, 10.8],
  target: [0, 0.1, 0],
};

export const MITO_CRISTAE_DIVE_CAMERA: CameraPreset = {
  position: [1.38, 0.85, 1.48],
  target: [0.82, 0.16, 0.28],
};

export const DEFAULT_ETC_CAMERA: CameraPreset = {
  position: [0.4, 3.8, 15.6],
  target: [0.5, 0.1, 0],
};

export const COMPLEX_POSITIONS = {
  complex_i: [-7.6, 0, 0] as [number, number, number],
  complex_ii: [-4.3, -0.52, 0.25] as [number, number, number],
  coenzyme_q: [-3.0, 0, -0.15] as [number, number, number],
  complex_iii: [-1.1, 0, 0] as [number, number, number],
  cytochrome_c: [0.7, 1.05, 0.15] as [number, number, number],
  complex_iv: [2.5, 0, 0] as [number, number, number],
  oxygen: [2.7, -1.85, 0.55] as [number, number, number],
  atp_synthase: [6.4, 0, 0] as [number, number, number],
  ant: [9.4, 0, 0] as [number, number, number],
  uncoupler_zone: [4.45, 0, 0] as [number, number, number],
};

export const ENTITY_CATALOG: Record<EntityId, EntityInfo> = {
  plasma_membrane: {
    id: 'plasma_membrane',
    name: 'Plasma Membrane',
    subtitle: 'Selectively Permeable Phospholipid Bilayer',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Flexible phospholipid bilayer enclosing the animal cell. Controls entry of glucose, fatty acids, and oxygen while powering ion pumps with mitochondrial ATP.',
    functionSummary:
      'Phospholipid bilayer enclosing the eukaryotic animal cell, regulating nutrient uptake (glucose, fatty acids, O₂) and ion homeostasis via ATP-driven pumps.',
    normalRole:
      'Imports respiratory substrates and relies heavily on mitochondrial ATP to power Na⁺/K⁺-ATPase and active transport.',
    protonPumping: 'Not part of the mitochondrial proton gradient.',
    inhibitorActionSummary:
      'When mitochondrial ETC inhibitors deplete cellular ATP, plasma membrane ion pumps fail, causing cellular swelling and loss of membrane potential.',
    inhibitionConsequence:
      'Severe bioenergetic failure impairs osmotic balance and excitable-cell signaling.',
    cameraFocus: { position: [1.0, 6.5, 16.0], target: [0, 0, 0] },
  },
  cytoplasm: {
    id: 'cytoplasm',
    name: 'Cytoplasm (Cytosol)',
    subtitle: 'Hydrated Metabolic Gel & Glycolysis Site',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Aqueous gel suspending all organelles and housing glycolysis, which converts glucose into pyruvate to feed mitochondrial respiration.',
    functionSummary:
      'Aqueous intracellular milieu suspending all organelles and housing glycolytic enzymes that convert glucose to pyruvate.',
    normalRole:
      'Supplies pyruvate, fatty acyl-CoA, and cytosolic ADP to mitochondria while receiving exported mitochondrial ATP to power cellular work.',
    protonPumping: 'Receives exported ATP via mitochondrial ADP/ATP Translocase (ANT).',
    inhibitorActionSummary:
      'When ETC inhibitors arrest aerobic respiration, cells switch to rapid cytosolic glycolysis, accumulating lactate.',
    inhibitionConsequence:
      'Aerobic ATP yield drops drastically (~30–32 ATP down to 2 ATP per glucose), causing lactic acidosis.',
    cameraFocus: { position: [0.6, 6.0, 14.8], target: [0, 0, 0] },
  },
  nucleus: {
    id: 'nucleus',
    name: 'Nucleus',
    subtitle: 'Double-Membrane Genomic Control Center',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Houses chromosomal DNA inside a pored nuclear envelope and encodes over 80% of the protein subunits that assemble the mitochondrial ETC.',
    functionSummary:
      'Double-membrane organelle housing chromosomal DNA and nuclear pores, encoding the majority of mitochondrial respiratory complex subunits.',
    normalRole:
      'Transcribes nuclear-encoded ETC subunits which are imported into mitochondria and assembled alongside mtDNA-encoded subunits.',
    protonPumping: 'Consumes ATP for DNA replication, transcription, and chromatin remodeling.',
    inhibitorActionSummary:
      'Chronic respiratory inhibition triggers retrograde stress signaling to the nucleus to upregulate glycolytic and antioxidant genes.',
    inhibitionConsequence:
      'Depletion of mitochondrial ATP stalls macromolecular synthesis and cell-cycle progression.',
    cameraFocus: { position: [-2.6, 4.6, 9.8], target: [-1.45, 0.35, -0.55] },
  },
  nucleolus: {
    id: 'nucleolus',
    name: 'Nucleolus',
    subtitle: 'Ribosome Biogenesis Core',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Dense, membrane-less core inside the nucleus that transcribes ribosomal RNA (rRNA) and assembles ribosomal subunits for protein synthesis.',
    functionSummary:
      'Subnuclear factory dedicated to rRNA transcription, processing, and assembly of large and small ribosomal subunits.',
    normalRole:
      'Produces cytosolic ribosomes needed to translate nuclear-encoded mitochondrial proteins (including ETC complexes and ATP synthase subunits).',
    protonPumping: 'High ATP consumer during active cell growth.',
    inhibitorActionSummary:
      'ATP depletion rapidly downregulates nucleolar rRNA transcription to conserve cellular energy.',
    inhibitionConsequence:
      'Reduces new protein synthesis capacity when oxidative phosphorylation is impaired.',
    cameraFocus: { position: [-2.1, 3.8, 7.6], target: [-1.3, 0.55, -0.45] },
  },
  rough_er: {
    id: 'rough_er',
    name: 'Rough Endoplasmic Reticulum',
    subtitle: 'Ribosome-Studded Protein Folding Network',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Flattened membrane sacs studded with ribosomes continuous with the nuclear envelope; synthesizes secretory/membrane proteins and transfers Ca²⁺ to mitochondria.',
    functionSummary:
      'Lamellar cisternal network covered in membrane-bound ribosomes that folds, glycosylates, and quality-checks nascent proteins.',
    normalRole:
      'Forms mitochondria-associated membranes (MAMs) that relay Ca²⁺ signals into mitochondria to boost TCA cycle NADH generation for the ETC.',
    protonPumping: 'Uses ATP-driven SERCA pumps to store Ca²⁺ inside the ER lumen.',
    inhibitorActionSummary:
      'Mitochondrial ATP loss disrupts ER Ca²⁺ stores and ATP-dependent chaperone folding.',
    inhibitionConsequence:
      'Triggers ER unfolded-protein stress and reduces metabolic stimulation of the ETC.',
    cameraFocus: { position: [-4.4, 4.3, 9.6], target: [-2.6, 0.2, 0.2] },
  },
  smooth_er: {
    id: 'smooth_er',
    name: 'Smooth Endoplasmic Reticulum',
    subtitle: 'Lipid Biosynthesis & Detoxification Tubules',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Ribosome-free branching membrane tubules that synthesize phospholipids and steroid hormones, detoxify lipophilic compounds, and regulate intracellular Ca²⁺.',
    functionSummary:
      'Interconnected tubular membrane mesh specializing in phospholipid synthesis, steroid metabolism, detoxification, and Ca²⁺ buffering.',
    normalRole:
      'Supplies essential membrane phospholipids (transferred at ER–mitochondria contact sites) required to build mitochondrial membranes and cristae.',
    protonPumping: 'Not a proton-pumping organelle.',
    inhibitorActionSummary:
      'Impaired mitochondrial respiration lowers ATP and NADPH availability needed for lipid biosynthesis.',
    inhibitionConsequence:
      'Alters membrane lipid remodeling and calcium homeostasis.',
    cameraFocus: { position: [-4.6, 3.8, 8.8], target: [-3.4, 0.1, 1.5] },
  },
  golgi_apparatus: {
    id: 'golgi_apparatus',
    name: 'Golgi Apparatus',
    subtitle: 'Vesicular Sorting & Glycosylation Stack',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Curved stack of cisternal membranes that modifies, sorts, and packages proteins and lipids into secretory vesicles for transport.',
    functionSummary:
      'Polarized stack of cis, medial, and trans cisternae that performs post-translational glycosylation, sulfation, and vesicle sorting.',
    normalRole:
      'Relies on continuous ATP and GTP from mitochondrial oxidative phosphorylation to power vesicle budding and motor-protein trafficking.',
    protonPumping: 'Uses vacuolar H⁺-ATPase for mild luminal acidification (distinct from ETC).',
    inhibitorActionSummary:
      'ETC poisons indirectly halt ATP-dependent vesicle fission and cytoskeletal transport.',
    inhibitionConsequence:
      'Secretory and membrane-renewal pathways stall during mitochondrial ATP depletion.',
    cameraFocus: { position: [1.6, 4.2, 10.2], target: [0.45, 0.25, -2.3] },
  },
  lysosome: {
    id: 'lysosome',
    name: 'Lysosome',
    subtitle: 'Acidic Digestive & Autophagy Organelle',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Membrane-bound vesicle packed with acid hydrolases that digests macromolecules and recycles damaged mitochondria via mitophagy.',
    functionSummary:
      'Low-pH (~4.5–5.0) degradative compartment housing proteases, lipases, and nucleases for macromolecule recycling and organelle quality control.',
    normalRole:
      'Clears depolarized or inhibitor-damaged mitochondria through PINK1/Parkin-mediated mitophagy, preserving a healthy respiratory network.',
    protonPumping: 'V-type H⁺-ATPase pumps protons inward using cytosolic ATP to maintain acidity.',
    inhibitorActionSummary:
      'Severe mitochondrial damage by ETC poisons or uncouplers (e.g., CCCP) triggers lysosomal mitophagy.',
    inhibitionConsequence:
      'ATP shortage can impair V-ATPase acidification and slow cellular turnover.',
    cameraFocus: { position: [3.2, 3.6, 8.2], target: [2.6, 0.25, -2.0] },
  },
  peroxisome: {
    id: 'peroxisome',
    name: 'Peroxisome',
    subtitle: 'Very-Long-Chain Fatty Acid Oxidation & Catalase',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Oxidative microbody containing catalase and oxidases that shortens very-long-chain fatty acids and neutralizes toxic hydrogen peroxide (H₂O₂).',
    functionSummary:
      'Single-membrane oxidative organelle performing α- and β-oxidation of very-long-chain fatty acids, plasmalogen synthesis, and ROS detoxification.',
    normalRole:
      'Shortens very-long-chain fatty acids into medium-chain acyl-CoAs that are then handed off to mitochondria for complete oxidation and ETC ATP yield.',
    protonPumping: 'Does not generate a proton gradient or ATP directly.',
    inhibitorActionSummary:
      'Works alongside mitochondria to buffer oxidative stress when ETC inhibitors elevate ROS.',
    inhibitionConsequence:
      'Peroxisomal oxidation releases heat rather than coupling to ATP synthesis directly.',
    cameraFocus: { position: [-1.4, 3.5, 9.2], target: [-0.85, 0.22, 3.25] },
  },
  centrosome: {
    id: 'centrosome',
    name: 'Centrosome (Centrioles)',
    subtitle: 'Microtubule-Organizing Center',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Orthogonal pair of cylindrical microtubule centrioles that nucleates the cytoskeleton tracks along which mitochondria travel through the cell.',
    functionSummary:
      'Primary microtubule-organizing center (MTOC) built from two perpendicular 9-triplet microtubule barrels embedded in pericentriolar material.',
    normalRole:
      'Anchors the polarized microtubule highway system used by kinesin and dynein motors to position mitochondria at high-ATP cellular zones.',
    protonPumping: 'Not involved in proton translocation.',
    inhibitorActionSummary:
      'Mitochondrial trafficking along centrosome-nucleated tracks slows when ATP production is blocked.',
    inhibitionConsequence:
      'Loss of ATP arrests mitosis and energy-dependent organelle positioning.',
    cameraFocus: { position: [2.2, 3.7, 7.8], target: [1.35, 0.3, -0.5] },
  },
  ribosomes: {
    id: 'ribosomes',
    name: 'Ribosomes',
    subtitle: 'mRNA-to-Protein Translation Complexes',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Ribonucleoprotein molecular machines (free in cytosol or bound to Rough ER) that translate mRNA into polypeptide chains, including nuclear-encoded ETC subunits.',
    functionSummary:
      'Two-subunit catalytic RNA–protein complexes (60S + 40S in eukaryotes) synthesizing all cellular proteins.',
    normalRole:
      'Free cytosolic ribosomes synthesize precursor subunits for Complexes I–V and ATP Synthase, which carry targeting sequences for mitochondrial import.',
    protonPumping: 'Heavy consumer of ATP/GTP during peptide bond elongation.',
    inhibitorActionSummary:
      'ETC inhibition depletes cellular GTP/ATP pools, rapidly suppressing protein translation.',
    inhibitionConsequence:
      'Halts replenishment of respiratory enzymes and cellular maintenance proteins.',
    cameraFocus: { position: [-2.8, 3.8, 9.6], target: [-2.2, 0.15, 2.2] },
  },
  cytoskeleton: {
    id: 'cytoskeleton',
    name: 'Cytoskeleton (Microtubules)',
    subtitle: 'Structural Scaffold & Organelle Highway',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Dynamic network of microtubules and actin filaments that maintains animal cell shape and guides ATP-powered transport of mitochondria and vesicles.',
    functionSummary:
      'Interwoven protein polymers (microtubules, actin microfilaments, intermediate filaments) providing mechanical integrity and directional intracellular transport.',
    normalRole:
      'Serves as physical rails for mitochondrial motility, directing mitochondria to regions of peak metabolic demand.',
    protonPumping: 'Consumes ATP/GTP for filament polymerization and motor protein walking.',
    inhibitorActionSummary:
      'ETC blockade deprives kinesin/dynein motors of ATP, arresting organelle movement.',
    inhibitionConsequence:
      'Impaired cytoskeletal remodeling and loss of polarized mitochondrial distribution.',
    cameraFocus: { position: [0.8, 5.2, 12.2], target: [0.6, 0.1, 0.8] },
  },
  cell_mitochondrion: {
    id: 'cell_mitochondrion',
    name: 'Mitochondrion',
    subtitle: 'Target Organelle · Oxidative Phosphorylation',
    scope: 'cell',
    category: 'Animal Cell Anatomy',
    briefNote:
      'Double-membrane powerhouse of the animal cell where the Electron Transport Chain and ATP Synthase reside on folded inner-membrane cristae. Click Zoom to dive inside.',
    functionSummary:
      'Double-membrane bioenergetic organelle embedded within the animal cell cytoplasm that generates the majority of cellular ATP via the Electron Transport Chain.',
    normalRole:
      'Oxidizes NADH and FADH₂ along its folded inner membrane cristae, pumping protons into the intermembrane space to drive rotary ATP Synthase.',
    protonPumping: 'Houses Complexes I, III, and IV proton pumps and Complex V (ATP Synthase).',
    inhibitorActionSummary:
      'Primary cellular target of Rotenone, Antimycin A, Cyanide, Oligomycin, Atractyloside, and protonophore uncouplers (DNP, CCCP, UCP1).',
    inhibitionConsequence:
      'Select to zoom smoothly inside the mitochondrion and explore its inner membrane cristae and live ETC complexes.',
    cameraFocus: HERO_MITO_ZOOM_CAMERA,
  },
  outer_membrane: {
    id: 'outer_membrane',
    name: 'Outer Mitochondrial Membrane (OMM)',
    subtitle: 'Porous Lipid Boundary',
    scope: 'organelle',
    category: 'Mitochondrial Anatomy',
    functionSummary:
      'Encloses the organelle and regulates exchange of small metabolites and ions with the cytosol via voltage-dependent anion channels (porins).',
    normalRole:
      'Permits free diffusion of pyruvate, ADP, ATP, inorganic phosphate, and small molecules (< 5 kDa) into the intermembrane space.',
    protonPumping: 'Not applicable — freely permeable to H⁺ ions.',
    inhibitorActionSummary:
      'ETC inhibitors and uncouplers traverse the outer membrane freely to access the inner membrane complexes.',
    inhibitionConsequence:
      'Does not directly participate in proton-motive force generation, but houses apoptosis regulators (e.g., Cytochrome c release pathways).',
    cameraFocus: { position: [0.5, 5.6, 11.2], target: [0, 0.2, 0] },
  },
  intermembrane_space: {
    id: 'intermembrane_space',
    name: 'Intermembrane Space (IMS)',
    subtitle: 'Proton-Accumulating Compartment (P-side)',
    scope: 'organelle',
    category: 'Mitochondrial Anatomy',
    functionSummary:
      'Narrow aqueous compartment between the outer and inner membranes where protons accumulate during electron transport.',
    normalRole:
      'Receives H⁺ pumped by Complexes I, III, and IV, creating an electrochemical gradient (higher [H⁺], lower pH, and positive charge relative to the matrix).',
    protonPumping: 'Positive (P-side) reservoir of the proton-motive force (Δp).',
    inhibitorActionSummary:
      'ETC blockers deplete IMS proton accumulation; ATP synthase inhibitors elevate it; uncouplers collapse it via proton leakage.',
    inhibitionConsequence:
      'Loss of the IMS proton reservoir eliminates the driving force for chemiosmotic ATP synthesis.',
    cameraFocus: { position: [-3.2, 4.4, 7.6], target: [-1.4, 0.5, 0.2] },
  },
  inner_membrane: {
    id: 'inner_membrane',
    name: 'Inner Mitochondrial Membrane (IMM)',
    subtitle: 'Proton-Impermeable Bioenergetic Barrier',
    scope: 'organelle',
    category: 'Mitochondrial Anatomy',
    functionSummary:
      'Cardiolipin-rich lipid bilayer impermeable to protons and most ions; houses Complexes I–IV, Coenzyme Q, ATP Synthase, and specific metabolite translocases.',
    normalRole:
      'Maintains electrical and chemical separation between the IMS and Matrix so that proton pumping builds usable chemiosmotic potential. Click to magnify into the ETC.',
    protonPumping: 'Acts as the electrical insulator enabling Δp across the membrane.',
    inhibitorActionSummary:
      'Primary site of action for all respiratory inhibitors, phosphorylation inhibitors, and lipid-soluble protonophore uncouplers.',
    inhibitionConsequence:
      'Any breach in IMM proton impermeability (via uncouplers) short-circuits oxidative phosphorylation and converts energy into heat.',
    cameraFocus: { position: [0.8, 3.6, 6.2], target: [0.2, 0.1, 0] },
  },
  cristae: {
    id: 'cristae',
    name: 'Cristae',
    subtitle: 'Invaginated Inner Membrane Folds',
    scope: 'organelle',
    category: 'Mitochondrial Anatomy',
    functionSummary:
      'Deep folds of the inner mitochondrial membrane that dramatically expand the surface area available for oxidative phosphorylation.',
    normalRole:
      'Concentrate respiratory chain supercomplexes along flat lamellar walls and ATP synthase dimers along curved cristae rims.',
    protonPumping: 'Localizes proton-motive microdomains for efficient ATP synthesis.',
    inhibitorActionSummary:
      'Site where ETC complexes and ATP synthase operate in close proximity. Select to transition into the magnified ETC simulation.',
    inhibitionConsequence:
      'Disruption of cristae integrity or respiratory complexes within cristae sharply lowers cellular bioenergetic capacity.',
    cameraFocus: { position: [2.4, 3.4, 6.4], target: [0.6, 0, 0] },
  },
  matrix: {
    id: 'matrix',
    name: 'Mitochondrial Matrix',
    subtitle: 'Catalytic Core (N-side)',
    scope: 'organelle',
    category: 'Mitochondrial Anatomy',
    functionSummary:
      'Gel-like inner compartment containing TCA cycle enzymes, pyruvate dehydrogenase, fatty acid β-oxidation enzymes, mtDNA, and ribosomes.',
    normalRole:
      'Generates NADH and FADH₂ electron donors, supplies O₂ and ADP + Pᵢ for respiration and ATP synthesis, and maintains lower [H⁺] (more alkaline pH).',
    protonPumping: 'Negative (N-side) donor compartment for proton translocation.',
    inhibitorActionSummary:
      'When ETC complexes are inhibited, matrix NADH/NAD⁺ ratio rises, causing secondary feedback inhibition of the TCA cycle.',
    inhibitionConsequence:
      'Impaired NADH re-oxidation slows aerobic metabolism and shifts cells toward anaerobic glycolysis.',
    cameraFocus: { position: [-1.8, 4.1, 7.2], target: [0, -0.3, 0] },
  },
  complex_i: {
    id: 'complex_i',
    name: 'Complex I — NADH Dehydrogenase',
    subtitle: 'NADH:Ubiquinone Oxidoreductase',
    scope: 'etc',
    category: 'Electron Transport Complex',
    functionSummary:
      'Large L-shaped transmembrane enzyme containing FMN and iron-sulfur (Fe-S) clusters that oxidizes matrix NADH and reduces Coenzyme Q.',
    normalRole:
      'Transfers 2 electrons from NADH → FMN → Fe-S clusters → CoQ (forming ubiquinol, QH₂) while coupling redox energy to conformational proton pumping.',
    protonPumping: 'Pumps 4 H⁺ from Matrix to IMS per 2 electrons transferred.',
    inhibitorActionSummary:
      'Inhibited by Rotenone, Amobarbital, and Piericidin A, which block electron transfer from Fe-S clusters to Coenzyme Q.',
    inhibitionConsequence:
      'NADH-linked respiration and Complex I proton pumping halt. Succinate/FADH₂ can still enter downstream via Complex II, maintaining reduced residual flow.',
    cameraFocus: { position: [-7.2, 2.2, 7.8], target: [-7.4, -0.1, 0] },
  },
  complex_ii: {
    id: 'complex_ii',
    name: 'Complex II — Succinate Dehydrogenase',
    subtitle: 'Succinate:Ubiquinone Oxidoreductase',
    scope: 'etc',
    category: 'Electron Transport Complex',
    functionSummary:
      'Membrane-bound TCA cycle enzyme containing FAD and Fe-S clusters anchored on the matrix leaflet of the inner membrane.',
    normalRole:
      'Oxidizes succinate to fumarate via enzyme-bound FADH₂ and transfers 2 electrons directly into the Coenzyme Q pool (Succinate/FADH₂ → Complex II → CoQ).',
    protonPumping: 'Does NOT pump protons (0 H⁺ translocated).',
    inhibitorActionSummary:
      'Inhibited competitively by Malonate (succinate analog) and at the ubiquinone-binding site by Carboxin.',
    inhibitionConsequence:
      'Succinate-driven electron entry ceases and TCA cycle flux slows, though NADH can still feed electrons into the chain through Complex I.',
    cameraFocus: { position: [-4.2, 1.8, 7.2], target: [-4.3, -0.3, 0] },
  },
  coenzyme_q: {
    id: 'coenzyme_q',
    name: 'Coenzyme Q (Ubiquinone / Ubiquinol)',
    subtitle: 'Lipophilic Mobile Electron Carrier',
    scope: 'etc',
    category: 'Mobile Electron Carrier',
    functionSummary:
      'Small hydrophobic quinone molecule diffusing laterally within the nonpolar core of the inner mitochondrial membrane.',
    normalRole:
      'Serves as the convergence point accepting electrons from both Complex I (NADH) and Complex II (FADH₂), becoming ubiquinol (QH₂) and shuttling electrons to Complex III.',
    protonPumping: 'Participates in net proton translocation via the Q-cycle at Complex III.',
    inhibitorActionSummary:
      'Upstream block (Complex I/II) leaves CoQ oxidized; downstream block (Complex III/IV) traps the CoQ pool in a fully reduced (QH₂) state.',
    inhibitionConsequence:
      'Piericidin A (at Complex I), Carboxin (at Complex II), and Antimycin A / Naphthoquinone (at Complex III) disrupt quinone redox cycling.',
    cameraFocus: { position: [-3.2, 1.9, 6.8], target: [-3.2, 0, 0] },
  },
  complex_iii: {
    id: 'complex_iii',
    name: 'Complex III — Cytochrome bc₁ Complex',
    subtitle: 'Ubiquinol:Cytochrome c Oxidoreductase',
    scope: 'etc',
    category: 'Electron Transport Complex',
    functionSummary:
      'Dimeric transmembrane complex housing cytochrome b, Rieske iron-sulfur protein, and cytochrome c₁.',
    normalRole:
      'Oxidizes ubiquinol (QH₂) via the Q-cycle, passing electrons one at a time to Cytochrome c on the IMS surface while translocating protons.',
    protonPumping: 'Pumps net 4 H⁺ into the IMS per 2 electrons passed to Cytochrome c.',
    inhibitorActionSummary:
      'Inhibited by Antimycin A (Qᵢ site), BAL / Dimercaprol (cytochrome b → c₁ transfer), and Naphthoquinone analogs (Qₒ site).',
    inhibitionConsequence:
      'Blocks electron transport from BOTH Complex I and Complex II simultaneously, arresting downstream O₂ reduction, proton pumping, and ATP synthesis.',
    cameraFocus: { position: [-1.0, 2.2, 7.5], target: [-1.1, 0.1, 0] },
  },
  cytochrome_c: {
    id: 'cytochrome_c',
    name: 'Cytochrome c',
    subtitle: 'Water-Soluble Peripheral Heme Protein',
    scope: 'etc',
    category: 'Mobile Electron Carrier',
    functionSummary:
      'Small mobile heme protein located on the intermembrane space face of the inner mitochondrial membrane.',
    normalRole:
      'Carries single electrons via reversible Fe³⁺/Fe²⁺ heme redox cycling from Complex III to the Cuₐ site of Complex IV.',
    protonPumping: 'Does not pump protons directly.',
    inhibitorActionSummary:
      'Remains oxidized when Complex III is blocked; accumulates in the reduced Fe²⁺ state when Complex IV is inhibited.',
    inhibitionConsequence:
      'Interruption of electron flow across Cytochrome c prevents terminal reduction of molecular oxygen at Complex IV.',
    cameraFocus: { position: [0.8, 2.3, 6.4], target: [0.7, 0.8, 0] },
  },
  complex_iv: {
    id: 'complex_iv',
    name: 'Complex IV — Cytochrome c Oxidase',
    subtitle: 'Terminal Respiratory Oxidase',
    scope: 'etc',
    category: 'Electron Transport Complex',
    functionSummary:
      'Transmembrane multi-subunit enzyme containing copper centers (Cuₐ, Cu_B) and heme groups (heme a, heme a₃).',
    normalRole:
      'Accepts electrons from Cytochrome c and transfers them to molecular oxygen (O₂), reducing O₂ to H₂O while pumping protons into the IMS.',
    protonPumping: 'Pumps 2 H⁺ per 2 electrons transferred (while consuming 2 matrix H⁺ to form H₂O).',
    inhibitorActionSummary:
      'Potently blocked by Cyanide (CN⁻), Carbon monoxide (CO), Azide (N₃⁻), and Hydrogen sulfide (H₂S) at the heme a₃–Cu_B oxygen-binding site.',
    inhibitionConsequence:
      'Immediately halts O₂ consumption and backs up the entire electron transport chain, collapsing the proton gradient and halting ATP synthesis.',
    cameraFocus: { position: [2.6, 2.2, 7.5], target: [2.5, 0, 0] },
  },
  oxygen: {
    id: 'oxygen',
    name: 'Molecular Oxygen (O₂ → H₂O)',
    subtitle: 'Final Electron Acceptor',
    scope: 'etc',
    category: 'Terminal Acceptor',
    functionSummary:
      'Electronegative terminal acceptor at the matrix-facing catalytic pocket of Complex IV.',
    normalRole:
      'Accepts 4 electrons and 4 matrix protons (O₂ + 4e⁻ + 4H⁺ → 2H₂O), sustaining the thermodynamic pull that drives the entire electron transport chain.',
    protonPumping: 'Consumes matrix H⁺ during water formation, reinforcing the pH gradient.',
    inhibitorActionSummary:
      'Complex IV poisons (CN⁻, CO, N₃⁻, H₂S) directly prevent O₂ binding and reduction; uncouplers markedly increase O₂ consumption.',
    inhibitionConsequence:
      'Without O₂ reduction, electron carriers remain locked in their reduced state and aerobic ATP generation ceases.',
    cameraFocus: { position: [2.9, 1.2, 6.6], target: [2.6, -1.2, 0.2] },
  },
  atp_synthase: {
    id: 'atp_synthase',
    name: 'ATP Synthase (Complex V — F₀/F₁)',
    subtitle: 'Rotary Chemiosmotic Molecular Motor',
    scope: 'etc',
    category: 'Oxidative Phosphorylation',
    functionSummary:
      'Multi-subunit rotary turbine composed of the membrane-embedded F₀ proton channel (c-ring + a-subunit) and matrix-facing F₁ catalytic hexamer (α₃β₃).',
    normalRole:
      'Channels IMS protons down their electrochemical gradient back into the matrix, rotating the c-ring and central γ-stalk to drive ATP synthesis from ADP + Pᵢ.',
    protonPumping: 'Consumes the proton gradient (IMS → Matrix H⁺ reentry) to synthesize ATP.',
    inhibitorActionSummary:
      'Oligomycin directly plugs the F₀ proton channel, locking the rotor; uncouplers bypass ATP synthase by leaking protons across the membrane.',
    inhibitionConsequence:
      'Blocking F₀ immediately halts ATP formation and creates severe proton back-pressure (high Δp) that secondarily stalls coupled electron transport.',
    cameraFocus: { position: [6.5, 2.1, 7.8], target: [6.4, -0.3, 0] },
  },
  ant: {
    id: 'ant',
    name: 'ADP/ATP Translocase (ANT)',
    subtitle: 'Adenine Nucleotide Antiporter',
    scope: 'etc',
    category: 'Oxidative Phosphorylation',
    functionSummary:
      'Abundant inner membrane antiporter performing obligate 1:1 exchange of matrix ATP⁴⁻ outward for cytosolic/IMS ADP³⁻ inward.',
    normalRole:
      'Exports newly synthesized ATP for cellular work while continuously replenishing matrix ADP required by ATP Synthase.',
    protonPumping: 'Electrogenic exchange driven indirectly by membrane potential (Δψ).',
    inhibitorActionSummary:
      'Inhibited by Atractyloside (and bongkrekic acid), locking the antiporter and halting ADP/ATP exchange across the IMM.',
    inhibitionConsequence:
      'Matrix ADP becomes depleted, halting ATP Synthase catalysis, building proton back-pressure, and sharply reducing coupled electron transport and O₂ use.',
    cameraFocus: { position: [9.0, 2.0, 7.2], target: [9.1, 0, 0] },
  },
};

export const INHIBITOR_CATEGORIES: InhibitorCategory[] = [
  'Complex I',
  'Complex II',
  'Complex III',
  'Complex IV',
  'Oxidative Phosphorylation',
];

export const INHIBITORS: Record<InhibitorId, InhibitorSpec> = {
  rotenone: {
    id: 'rotenone',
    name: 'Rotenone',
    category: 'Complex I',
    targetEntityId: 'complex_i',
    targetSiteLabel: 'Complex I — CoQ-binding site (Fe-S → CoQ)',
    bindingPosition: [-7.1, 0.05, 0.72],
    mechanism:
      'Binds schematically at the quinone-reduction pocket of Complex I, preventing electron transfer from terminal Fe-S clusters to Coenzyme Q.',
    downstreamConsequence:
      'NADH oxidation and Complex I proton pumping cease. Succinate/FADH₂ can still enter via Complex II, allowing reduced residual electron flow and O₂ consumption.',
    clinicalOrLabNote:
      'Plant-derived isoflavonoid widely used in bioenergetics research to isolate Complex II-linked respiration.',
    cameraFocus: { position: [-6.6, 2.1, 7.8], target: [-6.8, -0.1, 0] },
  },
  amobarbital: {
    id: 'amobarbital',
    name: 'Amobarbital',
    shortFormula: 'Amytal',
    category: 'Complex I',
    targetEntityId: 'complex_i',
    targetSiteLabel: 'Complex I — Iron-sulfur to CoQ transfer site',
    bindingPosition: [-7.25, -0.15, 0.75],
    mechanism:
      'Barbiturate that inhibits electron flow through the distal Fe-S clusters of Complex I to Coenzyme Q.',
    downstreamConsequence:
      'Arrests NADH-dependent proton pumping at Complex I and lowers overall proton gradient and ATP output, while Complex II remains functional.',
    clinicalOrLabNote:
      'Classic pharmacological Complex I inhibitor demonstrating selective blockade of NADH-linked substrates.',
    cameraFocus: { position: [-6.6, 2.1, 7.8], target: [-6.8, -0.1, 0] },
  },
  piericidin_a: {
    id: 'piericidin_a',
    name: 'Piericidin A',
    category: 'Complex I',
    targetEntityId: 'complex_i',
    targetSiteLabel: 'Complex I — Ubiquinone (CoQ) binding pocket',
    bindingPosition: [-6.95, 0.12, 0.72],
    mechanism:
      'Structural analog of ubiquinone that competes directly with Coenzyme Q at the Complex I reduction site.',
    downstreamConsequence:
      'Halts electron transfer from NADH into the CoQ pool and stops Complex I proton translocation; Complex II bypass remains available for FADH₂.',
    clinicalOrLabNote:
      'Streptomyces-derived antibiotic with high affinity for the Complex I quinone pocket.',
    cameraFocus: { position: [-6.6, 2.1, 7.8], target: [-6.8, -0.1, 0] },
  },
  malonate: {
    id: 'malonate',
    name: 'Malonate',
    shortFormula: '⁻OOC–CH₂–COO⁻',
    category: 'Complex II',
    targetEntityId: 'complex_ii',
    targetSiteLabel: 'Complex II — Succinate catalytic site (SDHA)',
    bindingPosition: [-4.3, -1.15, 0.85],
    mechanism:
      'Classic competitive inhibitor mimicking succinate; binds the active site of Succinate Dehydrogenase but cannot be dehydrogenated.',
    downstreamConsequence:
      'Blocks Succinate/FADH₂ electron entry into CoQ without affecting Complex I. Since Complex II pumps no protons, NADH-driven respiration continues at a slightly lower total rate.',
    clinicalOrLabNote:
      'Landmark probe used to map the TCA cycle and distinguish FADH₂-linked from NADH-linked electron flow.',
    cameraFocus: { position: [-4.1, 1.7, 7.4], target: [-4.3, -0.4, 0] },
  },
  carboxin: {
    id: 'carboxin',
    name: 'Carboxin',
    category: 'Complex II',
    targetEntityId: 'complex_ii',
    targetSiteLabel: 'Complex II — CoQ reduction pocket (SDHC/SDHD)',
    bindingPosition: [-4.05, -0.25, 0.78],
    mechanism:
      'Binds at the membrane-proximal ubiquinone site of Complex II, preventing electron transfer from Fe-S clusters to Coenzyme Q.',
    downstreamConsequence:
      'Halts FADH₂-linked electron supply to CoQ while leaving NADH oxidation through Complex I intact.',
    clinicalOrLabNote:
      'Selective succinate dehydrogenase inhibitor (fungicide) targeting the quinone-binding cleft.',
    cameraFocus: { position: [-4.1, 1.7, 7.4], target: [-4.3, -0.4, 0] },
  },
  antimycin_a: {
    id: 'antimycin_a',
    name: 'Antimycin A',
    category: 'Complex III',
    targetEntityId: 'complex_iii',
    targetSiteLabel: 'Complex III — Qᵢ site (cytochrome b_H → CoQ)',
    bindingPosition: [-1.05, -0.22, 0.85],
    mechanism:
      'Binds the Qᵢ (matrix-side) quinone reduction site of Cytochrome bc₁, interrupting the Q-cycle and blocking electron transfer to Cytochrome c.',
    downstreamConsequence:
      'Stops electron flow from BOTH Complex I and Complex II. Upstream CoQ becomes fully reduced, proton pumping collapses, O₂ consumption halts, and ATP production ceases.',
    clinicalOrLabNote:
      'Gold-standard Complex III inhibitor in mitochondrial respirometry; also elevates reactive oxygen species (ROS) formation at Qₒ.',
    cameraFocus: { position: [-0.8, 2.1, 7.8], target: [-1.0, 0.1, 0] },
  },
  bal: {
    id: 'bal',
    name: 'BAL (Dimercaprol)',
    shortFormula: 'British Anti-Lewisite',
    category: 'Complex III',
    targetEntityId: 'complex_iii',
    targetSiteLabel: 'Complex III — Cytochrome b to c₁ / Rieske Fe-S interface',
    bindingPosition: [-1.15, 0.42, 0.85],
    mechanism:
      'Disrupts electron transfer between cytochrome b and cytochrome c₁ (via the Rieske Fe-S factor) within Complex III.',
    downstreamConsequence:
      'Arrests both NADH- and FADH₂-derived electron flow downstream of CoQ, halting proton translocation, O₂ reduction, and ATP synthesis.',
    clinicalOrLabNote:
      'Historical thiol compound that revealed the site of electron transfer between cytochrome b and c₁.',
    cameraFocus: { position: [-0.8, 2.1, 7.8], target: [-1.0, 0.1, 0] },
  },
  naphthoquinone: {
    id: 'naphthoquinone',
    name: 'Naphthoquinone',
    shortFormula: 'Qₒ-site analog',
    category: 'Complex III',
    targetEntityId: 'complex_iii',
    targetSiteLabel: 'Complex III — Qₒ ubiquinol oxidation site',
    bindingPosition: [-1.35, 0.25, 0.85],
    mechanism:
      'Ubiquinone analog (e.g., 2-hydroxy-3-alkyl-1,4-naphthoquinone / atovaquone class) that blocks ubiquinol (QH₂) oxidation at the Qₒ site of Complex III.',
    downstreamConsequence:
      'Blocks electron delivery from CoQ to Cytochrome c, shutting down Complex III/IV proton pumping, O₂ consumption, and chemiosmotic ATP generation.',
    clinicalOrLabNote:
      'Basis for antiprotozoal therapeutics such as atovaquone targeting parasite cytochrome bc₁.',
    cameraFocus: { position: [-0.8, 2.1, 7.8], target: [-1.0, 0.1, 0] },
  },
  cyanide: {
    id: 'cyanide',
    name: 'Cyanide',
    shortFormula: 'CN⁻',
    category: 'Complex IV',
    targetEntityId: 'complex_iv',
    targetSiteLabel: 'Complex IV — Ferric heme a₃ (Fe³⁺) active center',
    bindingPosition: [2.55, -0.35, 0.85],
    mechanism:
      'Binds with extreme affinity to the oxidized ferric iron (Fe³⁺) of heme a₃ in Cytochrome c Oxidase, blocking oxygen binding and terminal electron transfer.',
    downstreamConsequence:
      'Instantly arrests O₂ reduction to H₂O. Electrons back up across Cytochrome c, III, CoQ, I, and II; proton pumping stops, Δp dissipates, and ATP synthesis collapses.',
    clinicalOrLabNote:
      'Rapidly lethal cellular asphyxiant causing histotoxic hypoxia despite normal blood oxygenation.',
    cameraFocus: { position: [2.7, 2.0, 7.8], target: [2.5, 0, 0] },
  },
  carbon_monoxide: {
    id: 'carbon_monoxide',
    name: 'Carbon Monoxide',
    shortFormula: 'CO',
    category: 'Complex IV',
    targetEntityId: 'complex_iv',
    targetSiteLabel: 'Complex IV — Ferrous heme a₃ (Fe²⁺) O₂-binding pocket',
    bindingPosition: [2.45, -0.45, 0.85],
    mechanism:
      'Binds competitively to the reduced ferrous form (Fe²⁺) of heme a₃ in Complex IV, preventing molecular oxygen from accepting terminal electrons.',
    downstreamConsequence:
      'Blocks terminal O₂ reduction, backs up the entire respiratory chain, collapses proton pumping, and halts mitochondrial ATP synthesis.',
    clinicalOrLabNote:
      'Impairs cellular respiration both by blocking Complex IV and by displacing O₂ from hemoglobin.',
    cameraFocus: { position: [2.7, 2.0, 7.8], target: [2.5, 0, 0] },
  },
  azide: {
    id: 'azide',
    name: 'Azide',
    shortFormula: 'N₃⁻',
    category: 'Complex IV',
    targetEntityId: 'complex_iv',
    targetSiteLabel: 'Complex IV — Heme a₃–Cu_B binuclear center',
    bindingPosition: [2.65, -0.22, 0.85],
    mechanism:
      'Binds the oxidized ferric heme a₃–Cu_B site of Cytochrome c Oxidase in a manner similar to cyanide, preventing O₂ reduction.',
    downstreamConsequence:
      'Completely halts electron transfer to O₂, stops proton pumping across Complexes I, III, and IV, depletes Δp, and terminates ATP production.',
    clinicalOrLabNote:
      'Common laboratory Complex IV inhibitor (sodium azide) used in biochemical assays.',
    cameraFocus: { position: [2.7, 2.0, 7.8], target: [2.5, 0, 0] },
  },
  hydrogen_sulfide: {
    id: 'hydrogen_sulfide',
    name: 'Hydrogen Sulfide',
    shortFormula: 'H₂S',
    category: 'Complex IV',
    targetEntityId: 'complex_iv',
    targetSiteLabel: 'Complex IV — Heme a₃–Cu_B catalytic site',
    bindingPosition: [2.5, -0.52, 0.85],
    mechanism:
      'Binds potently to the ferric heme a₃–Cu_B binuclear center of Complex IV, preventing oxygen coordination and electron transfer.',
    downstreamConsequence:
      'Shutting down Complex IV causes immediate arrest of O₂ consumption, complete upstream backup of electron carriers, and cessation of ATP production.',
    clinicalOrLabNote:
      'Toxic gas with potency comparable to cyanide against Cytochrome c Oxidase.',
    cameraFocus: { position: [2.7, 2.0, 7.8], target: [2.5, 0, 0] },
  },
  oligomycin: {
    id: 'oligomycin',
    name: 'Oligomycin',
    category: 'Oxidative Phosphorylation',
    targetEntityId: 'atp_synthase',
    targetSiteLabel: 'ATP Synthase — F₀ membrane proton channel',
    bindingPosition: [6.4, 0.08, 0.92],
    mechanism:
      'Macrolide antibiotic that binds the F₀ subunit (c-ring/a-subunit interface) of ATP Synthase, physically obstructing proton flow from the IMS back to the matrix.',
    downstreamConsequence:
      'F₀/F₁ rotation and ATP synthesis stop immediately. Because protons can no longer reenter through Complex V, the IMS proton gradient builds to extreme back-pressure, secondarily stalling electron flow and O₂ consumption.',
    clinicalOrLabNote:
      'Adding an uncoupler (e.g., DNP) after Oligomycin relieves proton back-pressure and restores O₂ consumption—confirming tight respiratory coupling.',
    cameraFocus: { position: [6.3, 2.0, 8.2], target: [6.4, -0.2, 0] },
  },
  atractyloside: {
    id: 'atractyloside',
    name: 'Atractyloside',
    category: 'Oxidative Phosphorylation',
    targetEntityId: 'ant',
    targetSiteLabel: 'ADP/ATP Translocase (ANT) — IMS-facing nucleotide binding site',
    bindingPosition: [9.4, 0.25, 0.82],
    mechanism:
      'Plant glycoside that competitively inhibits the ADP/ATP Translocase on the IMS face of the inner membrane, preventing ADP import into the matrix and ATP export.',
    downstreamConsequence:
      'Matrix ADP is rapidly exhausted, halting ATP Synthase catalysis. Without proton discharge through Complex V, Δp builds high back-pressure and coupled electron transport and O₂ use decline markedly.',
    clinicalOrLabNote:
      'Demonstrates respiratory control: oxidative phosphorylation requires continuous matrix ADP availability.',
    cameraFocus: { position: [8.4, 2.1, 8.2], target: [8.0, -0.1, 0] },
  },
};

export const UNCOUPLERS: Record<UncouplerId, UncouplerSpec> = {
  dnp: {
    id: 'dnp',
    name: 'DNP',
    fullName: '2,4-Dinitrophenol',
    type: 'Chemical Protonophore',
    mechanism:
      'Weak lipophilic acid that binds H⁺ in the acidic IMS (becoming neutral), diffuses rapidly across the hydrophobic lipid bilayer, and releases H⁺ into the alkaline matrix.',
    downstreamConsequence:
      'Dissipates the proton gradient without passing through ATP Synthase. Relieved of proton back-pressure, electron transport and O₂ consumption accelerate sharply, ATP synthesis drops, and free energy is released as heat.',
    physiologicalNote:
      'Historically misused as a weight-loss agent; caused fatal hyperthermia due to uncontrolled heat dissipation.',
    cameraFocus: { position: [4.2, 2.4, 11.4], target: [4.0, 0.1, 0] },
  },
  dnc: {
    id: 'dnc',
    name: 'DNC',
    fullName: 'Dinitrocresol (4,6-Dinitro-o-cresol)',
    type: 'Chemical Protonophore',
    mechanism:
      'Lipid-soluble phenolic protonophore closely related to DNP; shuttles protons directly across the inner mitochondrial membrane down their concentration gradient.',
    downstreamConsequence:
      'Collapses the electrochemical proton gradient, uncoupling oxidation from phosphorylation: electron flow and O₂ uptake surge while ATP production falls and heat rises.',
    physiologicalNote:
      'Agricultural and experimental uncoupler producing classic hypermetabolic heat generation.',
    cameraFocus: { position: [4.2, 2.4, 11.4], target: [4.0, 0.1, 0] },
  },
  cccp: {
    id: 'cccp',
    name: 'CCCP',
    fullName: 'Carbonyl Cyanide m-Chlorophenyl Hydrazone',
    type: 'Chemical Protonophore',
    mechanism:
      'Potent synthetic proton ionophore that cycles across the inner mitochondrial membrane carrying H⁺ from the IMS directly into the matrix.',
    downstreamConsequence:
      'Rapidly collapses Δp and membrane potential (Δψ). Respiratory complexes run at maximal unrestrained speed with elevated O₂ use, minimal ATP yield, and heat release.',
    physiologicalNote:
      'Standard laboratory uncoupler used to measure maximal respiratory capacity in mitochondrial bioenergetics.',
    cameraFocus: { position: [4.2, 2.4, 11.4], target: [4.0, 0.1, 0] },
  },
  thermogenin: {
    id: 'thermogenin',
    name: 'Thermogenin (UCP1)',
    fullName: 'Uncoupling Protein 1',
    type: 'Physiological Uncoupling Protein',
    mechanism:
      'Integral inner membrane channel protein expressed in brown adipose tissue mitochondria; activated by free fatty acids to open a regulated H⁺ leak pathway back into the matrix.',
    downstreamConsequence:
      'Bypasses ATP Synthase deliberately: electron transport and fatty acid oxidation accelerate, the proton gradient dissipates through UCP1, and metabolic energy is converted directly into physiological heat.',
    physiologicalNote:
      'Essential for non-shivering thermogenesis in newborns, hibernating mammals, and cold-adapted brown fat.',
    cameraFocus: { position: [4.4, 2.3, 10.6], target: [4.4, 0.1, 0] },
  },
};

export const GUIDED_STAGES: GuidedStage[] = [
  {
    id: 'stage-organelle',
    stepNumber: 1,
    title: 'Mitochondrial Architecture',
    subtitle: 'Double-membrane compartmentalization',
    talkingPoint:
      'Explore the outer membrane, intermembrane space, matrix, and deeply folded inner membrane cristae where oxidative phosphorylation is housed.',
    keyTakeaway:
      'Proton impermeability of the inner mitochondrial membrane (IMM) is essential for storing electrochemical energy.',
    viewMode: 'organelle',
    experimentMode: 'normal',
    inhibitorId: null,
    uncouplerId: null,
    selectedEntityId: 'inner_membrane',
    camera: DEFAULT_ORGANELLE_CAMERA,
  },
  {
    id: 'stage-etc-overview',
    stepNumber: 2,
    title: 'Electron Transport Chain Overview',
    subtitle: 'Normal aerobic respiration across the IMM',
    talkingPoint:
      'Electrons enter from NADH at Complex I and Succinate/FADH₂ at Complex II, converge on Coenzyme Q, pass through Complex III and Cytochrome c, and reduce O₂ to H₂O at Complex IV.',
    keyTakeaway:
      'Protons (H⁺) are pumped into the IMS at Complexes I, III, and IV — explicitly NOT at Complex II.',
    viewMode: 'etc',
    experimentMode: 'normal',
    inhibitorId: null,
    uncouplerId: null,
    selectedEntityId: 'complex_i',
    camera: DEFAULT_ETC_CAMERA,
  },
  {
    id: 'stage-chemiosmosis',
    stepNumber: 3,
    title: 'Chemiosmosis & ATP Synthase',
    subtitle: 'Rotary catalysis and nucleotide exchange',
    talkingPoint:
      'Accumulated IMS protons flow down their gradient through the F₀ channel of ATP Synthase, rotating the c-ring to synthesize ATP from ADP + Pᵢ in F₁ while ANT exchanges ADP in and ATP out.',
    keyTakeaway:
      'Electron transport and ATP synthesis are tightly coupled via the proton-motive force (Δp).',
    viewMode: 'etc',
    experimentMode: 'normal',
    inhibitorId: null,
    uncouplerId: null,
    selectedEntityId: 'atp_synthase',
    camera: { position: [6.8, 2.2, 9.2], target: [7.0, -0.1, 0] },
  },
  {
    id: 'stage-complex-i-ii',
    stepNumber: 4,
    title: 'Upstream Blockade: Complex I vs. Complex II',
    subtitle: 'Rotenone vs. Malonate — Dual entry points',
    talkingPoint:
      'Rotenone halts NADH electron transfer and H⁺ pumping at Complex I, yet Succinate/FADH₂ can still bypass into CoQ via Complex II. Malonate selectively blocks Complex II while Complex I stays active.',
    keyTakeaway:
      'Because CoQ collects electrons from two independent entry complexes, blocking Complex I alone does not completely abolish succinate-driven respiration.',
    viewMode: 'etc',
    experimentMode: 'inhibitor',
    inhibitorId: 'rotenone',
    uncouplerId: null,
    selectedEntityId: 'complex_i',
    camera: { position: [-5.6, 2.3, 9.8], target: [-5.8, -0.1, 0] },
    quickActions: [
      { label: 'Rotenone (CI)', experimentMode: 'inhibitor', inhibitorId: 'rotenone' },
      { label: 'Malonate (CII)', experimentMode: 'inhibitor', inhibitorId: 'malonate' },
      { label: 'Normal Flow', experimentMode: 'normal', inhibitorId: null },
    ],
  },
  {
    id: 'stage-complex-iii-iv',
    stepNumber: 5,
    title: 'Central & Terminal Blockade: Complex III & IV',
    subtitle: 'Antimycin A and Cyanide arrest total respiration',
    talkingPoint:
      'Inhibiting Complex III (Antimycin A) or Complex IV (Cyanide, CO, Azide, H₂S) blocks the shared downstream pathway, halting O₂ consumption, proton pumping, and ATP generation completely.',
    keyTakeaway:
      'Terminal blockade at Complex IV locks all upstream carriers in a reduced state and causes rapid bioenergetic collapse.',
    viewMode: 'etc',
    experimentMode: 'inhibitor',
    inhibitorId: 'cyanide',
    uncouplerId: null,
    selectedEntityId: 'complex_iv',
    camera: { position: [1.0, 2.4, 10.6], target: [0.8, 0, 0] },
    quickActions: [
      { label: 'Antimycin A (CIII)', experimentMode: 'inhibitor', inhibitorId: 'antimycin_a' },
      { label: 'Cyanide (CIV)', experimentMode: 'inhibitor', inhibitorId: 'cyanide' },
      { label: 'CO (CIV)', experimentMode: 'inhibitor', inhibitorId: 'carbon_monoxide' },
    ],
  },
  {
    id: 'stage-oxphos-block',
    stepNumber: 6,
    title: 'Oxidative Phosphorylation Inhibitors',
    subtitle: 'Oligomycin (F₀) & Atractyloside (ANT)',
    talkingPoint:
      'Oligomycin plugs the F₀ proton channel directly; Atractyloside blocks ADP/ATP translocase, starving F₁ of ADP. In both cases, H⁺ cannot return to the matrix, causing elevated proton back-pressure that stalls ETC.',
    keyTakeaway:
      'Unlike Complex III/IV poisons (low Δp), phosphorylation blockers produce an ELEVATED proton gradient alongside reduced O₂ uptake.',
    viewMode: 'etc',
    experimentMode: 'inhibitor',
    inhibitorId: 'oligomycin',
    uncouplerId: null,
    selectedEntityId: 'atp_synthase',
    camera: { position: [7.2, 2.4, 10.0], target: [7.2, -0.1, 0] },
    quickActions: [
      { label: 'Oligomycin (F₀)', experimentMode: 'inhibitor', inhibitorId: 'oligomycin' },
      { label: 'Atractyloside (ANT)', experimentMode: 'inhibitor', inhibitorId: 'atractyloside' },
    ],
  },
  {
    id: 'stage-uncouplers',
    stepNumber: 7,
    title: 'Uncoupling vs. Inhibition',
    subtitle: 'DNP, CCCP, and Thermogenin (UCP1)',
    talkingPoint:
      'Uncouplers allow protons to leak freely back into the matrix, bypassing ATP Synthase. Freed from back-pressure, electron transport and O₂ consumption accelerate while energy dissipates as heat.',
    keyTakeaway:
      'Inhibitors stop both electron flow and ATP synthesis; uncouplers accelerate electron flow & O₂ use while collapsing Δp into heat.',
    viewMode: 'etc',
    experimentMode: 'uncoupler',
    inhibitorId: null,
    uncouplerId: 'dnp',
    selectedEntityId: null,
    camera: { position: [2.2, 3.0, 14.2], target: [2.0, 0.1, 0] },
    quickActions: [
      { label: 'DNP (Protonophore)', experimentMode: 'uncoupler', uncouplerId: 'dnp' },
      { label: 'CCCP', experimentMode: 'uncoupler', uncouplerId: 'cccp' },
      { label: 'Thermogenin (UCP1)', experimentMode: 'uncoupler', uncouplerId: 'thermogenin' },
    ],
  },
  {
    id: 'stage-quiz-qa',
    stepNumber: 8,
    title: 'Test Your Understanding',
    subtitle: 'Question & Answer Time · Live Audience Poll',
    talkingPoint:
      'Enter the number of audience votes for each choice, then touch Reveal Answer to highlight the correct response in green and incorrect choices in red.',
    keyTakeaway:
      'Review ETC localization, Complex I–III inhibitors, and the core mechanistic difference between inhibitors and uncouplers.',
    viewMode: 'etc',
    experimentMode: 'normal',
    inhibitorId: null,
    uncouplerId: null,
    selectedEntityId: null,
    camera: DEFAULT_ETC_CAMERA,
    isQuizStage: true,
  },
];

export const SEMINAR_QUIZ_QUESTIONS = [
  {
    id: 'q1',
    number: 1,
    prompt: 'Where is the ETC located?',
    options: [
      { key: 'A' as const, label: 'Outer membrane' },
      { key: 'B' as const, label: 'Inner membrane' },
      { key: 'C' as const, label: 'Matrix' },
      { key: 'D' as const, label: 'Cytosol' },
    ],
    correctKey: 'B' as const,
    answerExplanation: 'B, the inner mitochondrial membrane',
  },
  {
    id: 'q2',
    number: 2,
    prompt: 'Which inhibitor acts on Complex I?',
    options: [
      { key: 'A' as const, label: 'Oligomycin' },
      { key: 'B' as const, label: 'Antimycin A' },
      { key: 'C' as const, label: 'Rotenone' },
      { key: 'D' as const, label: 'Cyanide' },
    ],
    correctKey: 'C' as const,
    answerExplanation: 'C, rotenone',
  },
  {
    id: 'q3',
    number: 3,
    prompt: 'Which compound competitively inhibits succinate dehydrogenase?',
    options: [
      { key: 'A' as const, label: 'Carboxin' },
      { key: 'B' as const, label: 'Malonate' },
      { key: 'C' as const, label: 'Azide' },
      { key: 'D' as const, label: 'CCCP' },
    ],
    correctKey: 'B' as const,
    answerExplanation: 'B, malonate',
  },
  {
    id: 'q4',
    number: 4,
    prompt: 'Which inhibitor blocks Complex III?',
    options: [
      { key: 'A' as const, label: 'Rotenone' },
      { key: 'B' as const, label: 'Antimycin A' },
      { key: 'C' as const, label: 'Cyanide' },
      { key: 'D' as const, label: 'DNP' },
    ],
    correctKey: 'B' as const,
    answerExplanation: 'B, antimycin A',
  },
  {
    id: 'q5',
    number: 5,
    prompt: 'How do uncouplers differ from ETC inhibitors?',
    options: [
      { key: 'A' as const, label: 'Block Complex IV' },
      { key: 'B' as const, label: 'Dissipate the gradient' },
      { key: 'C' as const, label: 'Raise ATP output' },
      { key: 'D' as const, label: 'Act only in the cytosol' },
    ],
    correctKey: 'B' as const,
    answerExplanation: 'B, they dissipate the proton gradient',
  },
];
