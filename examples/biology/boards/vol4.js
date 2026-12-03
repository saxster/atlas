// examples/biology/boards/vol4.js — Volume IV Biology worked-example & misconception boards (Ch 11–15, 15 boards).

import { drawBarModel } from '../../../engine/board_diagrams.js';
import { drawGeneticsLedger, drawEcologyPyramid, drawFeedbackLoop } from '../../../engine/bio_board_diagrams.js';
import { chargaffPercentages, trophicTransfer } from './model.js';

const CODON_VARIANTS = [
  { label: 'TAC-GGA-CTT -> Met-Pro-Glu', dna: ['T A C', 'G G A', 'C T T'], mrna: ['A U G', 'C C U', 'G A A'], aa: ['Met', 'Pro', 'Glu'] },
  { label: 'TAC-AAA-CGG -> Met-Phe-Ala', dna: ['T A C', 'A A A', 'C G G'], mrna: ['A U G', 'U U U', 'G C C'], aa: ['Met', 'Phe', 'Ala'] },
  { label: 'TAC-GTC-ACC -> Met-Gln-Trp', dna: ['T A C', 'G T C', 'A C C'], mrna: ['A U G', 'C A G', 'U G G'], aa: ['Met', 'Gln', 'Trp'] },
];

const bio11CodonTranslate = {
  id: 'bio11-codon-translate',
  subject: 'biology',
  kind: 'example',
  chapter: 11,
  sectionCode: '11.3',
  kicker: 'Ch 11 · Genetic Code',
  title: 'Transcribing DNA → mRNA → triplet codon → amino acid chain',
  prompt: 'Transcribe DNA template {given:TAC-GGA-CTT} into mRNA and translate into amino acids.',
  sayBack: 'Base pairing (A→U, T→A, C↔G) copies DNA into mRNA in the nucleus; ribosomes read mRNA three bases at a time to assemble an amino acid chain.',
  variants: CODON_VARIANTS,
  buildVariant(v) {
    return {
      ...this,
      prompt: `Transcribe DNA template {given:${v.dna.join(' · ')}} into mRNA, then translate into amino acids.`,
      steps: [
        {
          id: 'transcribe',
          label: 'Transcribe complementary mRNA (replace T with U)',
          math: `{given:\\text{DNA: } ${v.dna.join(' - ')}} \\rightarrow {moves:\\text{mRNA: } ${v.mrna.join(' - ')}}`,
          reason: 'RNA uses uracil (U) instead of thymine (T) to pair with adenine (A).',
          caption: 'RNA polymerase builds a complementary mRNA strand in the nucleus.',
        },
        {
          id: 'translate',
          kind: 'answer',
          label: 'Read each 3-base codon on the ribosome to pick one amino acid',
          math: `{moves:${v.mrna.join(' - ')}} \\rightarrow {proven:${v.aa.join(' - ')}}`,
          reason: 'Each triplet codon maps cleanly to one specific amino acid.',
          caption: `The ribosome links ${v.aa.join(', ')} in exact sequence order.`,
        },
      ],
      renderDiagram(pose) {
        return drawGeneticsLedger({
          ariaLabel: `DNA to mRNA to amino acid chain ${v.aa.join('-')}`,
          banner: '3 BASES = 1 CODON = 1 AMINO ACID',
          badges: [{ text: 'RNA uses U instead of T', role: 'proven' }],
          rows: [
            { label: 'DNA', items: v.dna, role: 'given' },
            { label: 'mRNA', items: v.mrna, role: 'moves' },
            { label: 'Protein', items: v.aa, role: 'proven' },
          ],
          footerLabel: 'Sequence of bases sets protein shape and function',
        }, pose);
      },
    };
  },
  steps: [],
};
Object.assign(bio11CodonTranslate, bio11CodonTranslate.buildVariant(CODON_VARIANTS[0]));

const bio11Chargaff = {
  id: 'bio11-chargaff',
  subject: 'biology',
  kind: 'example',
  chapter: 11,
  sectionCode: '11.2',
  kicker: 'Ch 11 · Base-Pair Accounting',
  title: 'Chargaff’s rule: if DNA is 28% adenine, find C, G, and T',
  prompt: 'A double-stranded DNA sample contains {given:28\\%\\text{ adenine (A)}}. Find %T, %C, and %G.',
  sayBack: 'Because A pairs with T and C pairs with G across the double helix, %A = %T and %C = %G = (100% − 2×%A) ÷ 2.',
  steps: [
    {
      id: 'at',
      label: 'Every A pairs with a T, so %T equals %A',
      math: '\\%A = {given:28\\%} \\rightarrow \\%T = {given:28\\%},\\quad A + T = 56\\%',
      reason: 'Complementary hydrogen bonds lock adenine and thymine in a 1:1 ratio.',
      caption: 'Adenine and thymine together account for 56% of all bases.',
    },
    {
      id: 'cg',
      kind: 'answer',
      label: 'Split the remaining 44% equally between C and G',
      math: 'C + G = 100\\% - 56\\% = 44\\% \\rightarrow {proven:\\%C = 22\\%,\\; \\%G = 22\\%}',
      reason: 'All four base percentages always sum to 100%.',
      caption: 'Double-check: 28 + 28 + 22 + 22 = 100 percent.',
    },
  ],
  renderDiagram(pose) {
    const p = chargaffPercentages(28);
    return drawBarModel({
      ariaLabel: 'Chargaff base pair percentages summing to 100 percent',
      banner: 'DOUBLE-STRANDED DNA: %A = %T AND %C = %G',
      badges: [{ text: '28 + 28 + 22 + 22 = 100%', role: 'proven' }],
      bars: [
        {
          label: 'DNA bases',
          segments: [
            { weight: p.A, label: `A ${p.A}%`, role: 'given' },
            { weight: p.T, label: `T ${p.T}%`, role: 'given' },
            { weight: p.C, label: `C ${p.C}%`, role: 'proven' },
            { weight: p.G, label: `G ${p.G}%`, role: 'proven' },
          ],
        },
      ],
    }, pose);
  },
};

const bio11SilentMutationTrap = {
  id: 'bio11-silent-mutation-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 11,
  sectionCode: '11.4',
  kicker: 'Ch 11 · Watch Out',
  title: 'A single base mutation does NOT always change the protein',
  ctaLabel: 'Check synonymous codons',
  prompt: 'Mutate mRNA codon {given:CCU} to {moves:CCC} in the third base position.',
  sayBack: 'Because 64 codons encode only 20 amino acids, several codons map to the same amino acid — making some single-base changes silent.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: claiming every DNA mutation breaks the protein',
      math: '\\text{Base change} \\neq {moves:\\text{always harmful change}}',
      reason: 'Many amino acids have two to four synonymous codons.',
      caption: 'The genetic code has built-in redundancy.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Both CCU and CCC translate to Proline (silent mutation)',
      math: '{given:\\text{CCU}} \\rightarrow \\text{Pro},\\quad {moves:\\text{CCC}} \\rightarrow {proven:\\text{Pro (unchanged)}}',
      reason: 'Same amino acid sequence means the exact same folded protein.',
      caption: 'Mutations can be silent, harmful, or occasionally helpful.',
    },
  ],
  renderDiagram(pose) {
    return drawGeneticsLedger({
      ariaLabel: 'Silent mutation CCU to CCC both coding for Proline',
      banner: '64 CODONS FOR 20 AMINO ACIDS -> REDUNDANCY',
      badges: [{ text: 'CCU and CCC both build Proline', role: 'proven' }],
      rows: [
        { label: 'Original', items: ['A U G', 'C C U', 'G A A'], role: 'given' },
        { label: 'Mutated', items: ['A U G', 'C C C', 'G A A'], role: 'moves' },
        { label: 'Protein', items: ['Met', 'Pro (same)', 'Glu'], role: 'proven' },
      ],
      footerLabel: 'Not every DNA base change alters the final amino acid',
    }, pose);
  },
};

const bio11GeneLeavesTrap = {
  id: 'bio11-gene-leaves-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 11,
  sectionCode: '11.3',
  kicker: 'Ch 11 · Watch Out',
  title: 'DNA stays protected inside the nucleus; mRNA carries the copy',
  ctaLabel: 'Trace the master copy vs messenger copy',
  prompt: 'Explain how nuclear DNA instructs ribosomes sitting out in the cytoplasm.',
  sayBack: 'DNA is too huge and valuable to leave the nucleus; transcription makes a disposable mRNA copy that exits nuclear pores to reach ribosomes.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: saying DNA travels out to the ribosome',
      math: '\\text{DNA} \\neq {moves:\\text{leaves the nucleus}}',
      reason: 'DNA chromosomes stay locked inside the nuclear envelope in eukaryotes.',
      caption: 'The library master blueprint never leaves the vault.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'mRNA carries a single-gene photocopy out to cytoplasmic ribosomes',
      math: '\\text{Nucleus: DNA} \\rightarrow {proven:\\text{mRNA exits pore}} \\rightarrow \\text{Ribosome builds protein}',
      reason: 'Many mRNA copies can be translated at once while DNA remains safe.',
      caption: 'Transcription in the nucleus feeds translation in the cytoplasm.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'DNA stays in nucleus while mRNA carries message to ribosome',
      banner: 'DNA STAYS IN NUCLEUS · mRNA EXITS TO RIBOSOME',
      badges: [{ text: 'Master blueprint stays safe inside vault', role: 'proven' }],
      bars: [
        { label: 'Nucleus', segments: [{ weight: 6, label: 'DNA (stays)', role: 'stays' }, { weight: 4, label: 'Copies mRNA', role: 'given' }] },
        { label: 'Cytoplasm', segments: [{ weight: 5, label: 'mRNA arrives', role: 'moves' }, { weight: 5, label: 'Ribosome -> protein', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio12MitosisMeiosis = {
  id: 'bio12-mitosis-meiosis',
  subject: 'biology',
  kind: 'example',
  chapter: 12,
  sectionCode: '12.4',
  kicker: 'Ch 12 · Cell Division',
  title: 'Mitosis (2n → 2×2n clones) vs Meiosis (2n → 4×n gametes)',
  prompt: 'Start with one diploid human cell ({given:2n = 46}). Compare mitosis and meiosis.',
  sayBack: 'Mitosis performs one division for two genetically identical diploid (2n) growth cells; meiosis performs two divisions for four genetically varied haploid (n) gametes.',
  steps: [
    {
      id: 'mitosis',
      label: 'Mitosis: 1 division yields 2 identical diploid (46) body cells',
      math: '46 \\xrightarrow{\\text{copy}} 46\\text{ (doubled)} \\xrightarrow{\\text{1 split}} {given:2 \\times 46\\text{ (identical)}}',
      reason: 'Growth and tissue repair require exact genetic copies.',
      caption: 'Skin and gut cells divide by mitosis to keep 46 chromosomes.',
    },
    {
      id: 'predict-meio',
      kind: 'predict-gate',
      label: 'Predict why sperm and egg cells must halve chromosome count',
      math: 'n\\text{ (sperm)} + n\\text{ (egg)} = 2n\\text{ (zygote)}',
      reason: 'Check what would happen if two diploid (46) gametes fused.',
      caption: 'Decide the chromosome number in each human gamete after meiosis.',
      predict: {
        prompt: 'Meiosis turns one diploid (46) germ cell into:',
        choices: [
          { id: 'four', label: '4 genetically varied haploid (23) gametes', role: 'proven', isCorrect: true, feedback: 'Exact: 23 + 23 restores 46 cleanly at fertilisation.' },
          { id: 'two', label: '2 identical diploid (46) gametes', role: 'moves', isCorrect: false, feedback: 'Fusing 46 + 46 would double chromosomes to 92 every generation.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Meiosis halves chromosome count and shuffles alleles across 4 gametes',
      math: '46 \\xrightarrow{\\text{meiosis (2 splits)}} {proven:4 \\times 23\\text{ (genetically varied)}}',
      reason: 'Independent assortment and crossing-over create unique siblings.',
      caption: 'Mitosis preserves 2n for repair; meiosis halves to n for reproduction.',
    },
  ],
  renderDiagram(pose) {
    return drawGeneticsLedger({
      ariaLabel: 'Mitosis 2x46 identical vs Meiosis 4x23 varied gametes',
      banner: 'MITOSIS: 2 × 2n CLONES · MEIOSIS: 4 × n GAMETES',
      badges: [{ text: '23 + 23 = 46 restored at fertilisation', role: 'proven' }],
      rows: [
        { label: 'Start', items: ['1 cell (2n = 46)'], role: 'stays' },
        { label: 'Mitosis', items: ['Clone (46)', 'Clone (46)'], role: 'given' },
        { label: 'Meiosis', items: ['Gamete (23)', 'Gamete (23)', 'Gamete (23)', 'Gamete (23)'], role: 'proven' },
      ],
      footerLabel: '1 division -> growth clones · 2 divisions -> varied gametes',
    }, pose);
  },
};

const bio12NinetyTwoTrap = {
  id: 'bio12-92-chromosomes-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 12,
  sectionCode: '12.1',
  kicker: 'Ch 12 · Watch Out',
  title: 'After DNA replication: 46 chromosomes (92 chromatids), NOT 92',
  ctaLabel: 'Count centromeres, not arms',
  prompt: 'A human cell finishes S-phase DNA copying before mitosis begins.',
  sayBack: 'We count chromosomes by centromeres: after S-phase, each of the 46 chromosomes is X-shaped with two sister chromatids (92 chromatids total, still 46 chromosomes).',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: saying DNA replication creates 92 chromosomes',
      math: '\\text{After S-phase} \\neq {moves:92\\text{ chromosomes}}',
      reason: 'The two sister copies stay joined at one shared centromere.',
      caption: 'Doubling DNA mass doubles chromatids while centromere count stays 46.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Count centromeres: 46 X-shaped chromosomes = 92 sister chromatids',
      math: '\\text{Centromeres} = {stays:46\\text{ chromosomes}},\\quad \\text{DNA strands} = {proven:92\\text{ chromatids}}',
      reason: 'Sister chromatids become separate chromosomes only when centromeres split in anaphase.',
      caption: 'One centromere equals one chromosome, whether I-shaped or X-shaped.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Chromosome count vs chromatid count after S phase',
      banner: 'COUNT CENTROMERES: 46 CHROMOSOMES = 92 CHROMATIDS',
      badges: [{ text: '1 centromere = 1 chromosome (I or X)', role: 'proven' }],
      bars: [
        { label: 'Before S-phase', segments: [{ weight: 5, label: '46 chromosomes (I)', role: 'given' }, { weight: 5, label: '46 chromatids', role: 'stays' }] },
        { label: 'After S-phase', segments: [{ weight: 5, label: '46 chromosomes (X)', role: 'proven' }, { weight: 5, label: '92 chromatids', role: 'moves' }] },
      ],
    }, pose);
  },
};

const PUNNETT_VARIANTS = [
  { label: 'Aa × Aa (3:1 phenotype)', top: ['A', 'a'], left: ['A', 'a'], cells: [[{ t: 'AA', role: 'given' }, { t: 'Aa', role: 'given' }], [{ t: 'Aa', role: 'given' }, { t: 'aa', role: 'moves' }]], geno: '1 AA : 2 Aa : 1 aa', pheno: '3 dominant : 1 recessive (75% : 25%)' },
  { label: 'Aa × aa test cross (1:1)', top: ['A', 'a'], left: ['a', 'a'], cells: [[{ t: 'Aa', role: 'given' }, { t: 'aa', role: 'moves' }], [{ t: 'Aa', role: 'given' }, { t: 'aa', role: 'moves' }]], geno: '2 Aa : 2 aa (1:1)', pheno: '1 dominant : 1 recessive (50% : 50%)' },
  { label: 'AA × aa (100% carriers)', top: ['A', 'A'], left: ['a', 'a'], cells: [[{ t: 'Aa', role: 'proven' }, { t: 'Aa', role: 'proven' }], [{ t: 'Aa', role: 'proven' }, { t: 'Aa', role: 'proven' }]], geno: '4 Aa (100% heterozygous)', pheno: '100% dominant phenotype' },
];

const bio13PunnettMono = {
  id: 'bio13-punnett-mono',
  subject: 'biology',
  kind: 'example',
  chapter: 13,
  sectionCode: '13.2',
  kicker: 'Ch 13 · Monohybrid Inheritance',
  title: 'Reading 3:1 phenotype vs 1:2:1 genotype from a Punnett square',
  prompt: 'Cross two heterozygous pea plants: {given:Aa \\times Aa}. Find genotype and phenotype ratios.',
  sayBack: 'A Punnett square lists equally likely gamete pairings per birth: Aa × Aa yields 1 AA : 2 Aa : 1 aa genotype and 3 dominant : 1 recessive phenotype.',
  variants: PUNNETT_VARIANTS,
  buildVariant(v) {
    return {
      ...this,
      prompt: `Cross parents {given:${v.top.join('')} \\times ${v.left.join('')}}. Find the genotype and phenotype ratios.`,
      steps: [
        {
          id: 'gametes',
          label: 'Segregate parent alleles into single-letter gametes',
          math: `\\text{Top gametes: } ${v.top.join(', ')}\\quad |\\quad \\text{Side gametes: } ${v.left.join(', ')}`,
          reason: 'Meiosis puts exactly one allele of each gene into every gamete.',
          caption: 'Combine each row gamete with each column gamete inside the 2×2 grid.',
        },
        {
          id: 'ratios',
          kind: 'answer',
          label: 'Separate genotype ratio from visible phenotype ratio',
          math: `\\text{Genotype: } {given:${v.geno}} \\quad | \\quad \\text{Phenotype: } {proven:${v.pheno}}`,
          reason: 'Each box represents the probability for every individual offspring.',
          caption: `This cross predicts ${v.pheno}.`,
        },
      ],
      renderDiagram(pose) {
        return drawGeneticsLedger({
          mode: 'punnett',
          ariaLabel: `Punnett square for ${v.label}`,
          banner: 'GAMETES ON EDGES · ZYGOTES INSIDE BOXES',
          badges: [{ text: v.pheno, role: 'proven' }],
          top: v.top,
          left: v.left,
          cells: v.cells,
          footerLabel: `Genotype: ${v.geno}`,
        }, pose);
      },
    };
  },
  steps: [],
};
Object.assign(bio13PunnettMono, bio13PunnettMono.buildVariant(PUNNETT_VARIANTS[0]));

const bio13AboCodom = {
  id: 'bio13-abo-codom',
  subject: 'biology',
  kind: 'example',
  chapter: 13,
  sectionCode: '13.3',
  kicker: 'Ch 13 · Codominance',
  title: 'ABO blood groups: how I^A I^O × I^B I^O can produce all 4 types',
  prompt: 'Cross a Group A parent ({given:I^A I^O}) with a Group B parent ({moves:I^B I^O}).',
  sayBack: 'I^A and I^B are codominant while I^O is recessive, so two heterozygous A and B parents have a 25% chance each of AB, A, B, or O.',
  steps: [
    {
      id: 'codom',
      label: 'Both I^A and I^B express together in an I^A I^B child',
      math: 'I^A + I^B \\rightarrow {proven:\\text{Blood Group AB (codominant)}}',
      reason: 'Neither allele hides the other; red blood cells display both A and B antigens.',
      caption: 'Codominance expresses both alleles side by side.',
    },
    {
      id: 'predict-o',
      kind: 'predict-gate',
      label: 'Predict whether Group A and Group B parents can have a Group O child',
      math: 'I^A I^O \\times I^B I^O \\rightarrow \\{I^A I^B,\\; I^A I^O,\\; I^B I^O,\\; {moves:?}\\}',
      reason: 'Check what happens when both parents pass their hidden recessive I^O allele.',
      caption: 'Decide if Blood Group O is possible from these two parents.',
      predict: {
        prompt: 'Can heterozygous Group A (I^A I^O) and Group B (I^B I^O) parents have a Group O child?',
        choices: [
          { id: 'yes', label: 'Yes — 25% chance (I^O I^O)', role: 'proven', isCorrect: true, feedback: 'Spot on: 1 in 4 boxes pairs I^O from both parents to make Group O.' },
          { id: 'no', label: 'No — children can only be A, B, or AB', role: 'moves', isCorrect: false, feedback: 'Each parent carries a hidden recessive I^O allele that can pair together.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'All four blood groups appear in a 1 : 1 : 1 : 1 ratio',
      math: '25\\%\\text{ AB} : 25\\%\\text{ A} : 25\\%\\text{ B} : {proven:25\\%\\text{ O}}',
      reason: 'Multiple alleles plus codominance create four distinct phenotypes from one gene.',
      caption: 'A single 2×2 grid accounts for every ABO blood type.',
    },
  ],
  renderDiagram(pose) {
    return drawGeneticsLedger({
      mode: 'punnett',
      ariaLabel: 'ABO codominance Punnett square producing AB, A, B, and O',
      banner: 'CODOMINANCE: I^A & I^B BOTH EXPRESS · I^O RECESSIVE',
      badges: [{ text: '25% AB · 25% A · 25% B · 25% O', role: 'proven' }],
      top: ['I^A', 'I^O'],
      left: ['I^B', 'I^O'],
      cells: [
        [{ t: 'AB', role: 'proven' }, { t: 'B', role: 'moves' }],
        [{ t: 'A', role: 'given' }, { t: 'O', role: 'stays' }],
      ],
      footerLabel: 'All 4 blood groups emerge from two heterozygous parents',
    }, pose);
  },
};

const bio13DominantCommonTrap = {
  id: 'bio13-dominant-common-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 13,
  sectionCode: '13.1',
  kicker: 'Ch 13 · Watch Out',
  title: 'Dominant does NOT mean more common in a population',
  ctaLabel: 'Compare dominance with allele frequency',
  prompt: 'Polydactyly (six fingers) is caused by a {moves:dominant allele}, yet over 99% of humans have five fingers.',
  sayBack: 'Dominance describes how one allele masks another inside a single heterozygote; how common an allele is in a population depends on ancestry and selection.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: assuming dominant traits must be the majority',
      math: '\\text{Dominant allele} \\neq {moves:\\text{common in population}}',
      reason: 'A dominant allele can remain extremely rare across the human population.',
      caption: 'Dominance is a biochemical rule inside one cell, not a popularity vote.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Keep single-cell expression separate from population frequency',
      math: '\\text{Heterozygote } Aa \\rightarrow A\\text{ shows},\\quad \\text{Population: } {proven:99.8\\%\\; aa\\text{ (5 fingers)}}',
      reason: 'Type O blood (recessive) is also far more common than Group AB worldwide.',
      caption: 'Check data for allele frequency; never guess from dominance alone.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Rare dominant polydactyly allele vs common recessive five-finger allele',
      banner: 'DOMINANCE != POPULATION FREQUENCY',
      badges: [{ text: '5 fingers (recessive) > 99% of people', role: 'proven' }],
      bars: [
        { label: '6 fingers (Dom)', segments: [{ weight: 1, label: '<0.2%', role: 'moves' }, { weight: 9, label: 'Rare despite dominance', role: 'stays' }] },
        { label: '5 fingers (Rec)', segments: [{ weight: 10, label: '>99.8% of humans', role: 'proven' }] },
      ],
    }, pose);
  },
};

const bio14SelectionFilter = {
  id: 'bio14-selection-filter',
  subject: 'biology',
  kind: 'example',
  chapter: 14,
  sectionCode: '14.2',
  kicker: 'Ch 14 · Natural Selection',
  title: 'Antibiotic resistance in 3 generations: variation → survival → inheritance',
  prompt: 'Treat a huge bacterial colony containing {moves:10\\% pre-existing resistant mutants} with an antibiotic.',
  sayBack: 'Random mutation creates variation BEFORE the antibiotic arrives; the drug filters out susceptible cells, so resistant survivors reproduce and pass their allele on.',
  steps: [
    {
      id: 'var',
      label: 'Random mutation already existed in a few bacteria before treatment',
      math: '\\text{Gen 1: } {given:90\\%\\text{ susceptible}} + {moves:10\\%\\text{ already resistant}}',
      reason: 'Bacteria do not wait for the drug to invent a mutation.',
      caption: 'Genetic variation is present inside the population beforehand.',
    },
    {
      id: 'predict-sel',
      kind: 'predict-gate',
      label: 'Predict what changes across Generations 2 and 3 under antibiotic use',
      math: '\\text{Drug kills } 90\\% \\rightarrow \\text{Survivors reproduce}',
      reason: 'Compare which individuals leave offspring to who "learns" resistance.',
      caption: 'Select the exact Darwinian explanation for rising resistance.',
      predict: {
        prompt: 'Why is the bacterial colony 88% resistant by Generation 3?',
        choices: [
          { id: 'filter', label: 'Pre-existing resistant bacteria survived and passed their alleles to offspring', role: 'proven', isCorrect: true, feedback: 'Spot on: differential survival shifts population allele frequency over generations.' },
          { id: 'learn', label: 'Individual bacteria got used to the drug and mutated on purpose', role: 'moves', isCorrect: false, feedback: 'Selection filters pre-existing random variation; cells never mutate intentionally.' },
        ],
      },
    },
    {
      id: 'ans',
      kind: 'answer',
      label: 'Allele frequency shifts across generations: 10% → 45% → 88%',
      math: '\\text{Variation} \\rightarrow \\text{Selection} \\rightarrow \\text{Inheritance} \\rightarrow {proven:\\text{Resistant population}}',
      reason: 'Populations evolve across generations; individual organisms do not.',
      caption: 'Finishing full antibiotic courses reduces the chance of resistant survivors rebounding.',
    },
  ],
  renderDiagram(pose) {
    return drawEcologyPyramid({
      mode: 'selection',
      ariaLabel: 'Antibiotic resistant allele frequency rising from 10 to 88 percent over 3 generations',
      banner: 'VARIATION FIRST -> SELECTION -> INHERITANCE',
      badges: [{ text: 'Resistant share: 10% -> 45% -> 88%', role: 'proven' }],
    }, pose);
  },
};

const bio14TryingAdaptTrap = {
  id: 'bio14-trying-adapt-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 14,
  sectionCode: '14.2',
  kicker: 'Ch 14 · Watch Out',
  title: 'Organisms NEVER mutate "on purpose" to adapt to an environment',
  ctaLabel: 'Check random mutation vs non-random survival',
  prompt: 'Explain how desert foxes evolved large ears without "trying" to stay cool.',
  sayBack: 'Mutations happen randomly; the environment then acts as a non-random filter favouring individuals whose existing traits aid survival and reproduction.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: writing "foxes grew big ears in order to lose heat"',
      math: '\\text{Evolution} \\neq {moves:\\text{goal-directed trying}}',
      reason: 'Need cannot edit DNA; traits arise from random genetic variation first.',
      caption: 'Avoid "in order to" or "tried to adapt" in evolution answers.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Random ear-size variation + survival advantage = larger average ears',
      math: '{given:\\text{Random mutation}} + {proven:\\text{Non-random survival}} \\rightarrow \\text{Adaptation}',
      reason: 'Foxes born with slightly bigger ears stayed cooler and raised more pups.',
      caption: 'Mutation is random; natural selection is the non-random filter.',
    },
  ],
  renderDiagram(pose) {
    return drawEcologyPyramid({
      mode: 'selection',
      ariaLabel: 'Allele shift for larger ears across generations by survival filter',
      banner: 'RANDOM MUTATION · NON-RANDOM SURVIVAL FILTER',
      badges: [{ text: 'Populations adapt · individuals do not choose', role: 'proven' }],
      generations: [
        { label: 'Ancestors', pct: 15, role: 'given' },
        { label: 'Mid gen', pct: 52, role: 'stays' },
        { label: 'Desert gen', pct: 91, role: 'proven' },
      ],
      footerLabel: 'No organism chooses its mutations; survival filters existing alleles',
    }, pose);
  },
};

const PYRAMID_VARIANTS = [
  { label: 'Grassland: 10,000 kJ producers', base: 10000 },
  { label: 'Kelp forest: 50,000 kJ producers', base: 50000 },
  { label: 'Savanna: 20,000 kJ producers', base: 20000 },
];

const bio15EnergyPyramid = {
  id: 'bio15-energy-pyramid',
  subject: 'biology',
  kind: 'example',
  chapter: 15,
  sectionCode: '15.1',
  kicker: 'Ch 15 · Trophic Energy Budget',
  title: 'The 10% trophic transfer rule: why food chains stay short',
  prompt: 'Producers capture {proven:10,000\\text{ kJ}} of chemical energy. Track 10% transfers up 3 levels.',
  sayBack: 'About 90% of energy is lost at each trophic step via respiration heat, movement, and waste, leaving only ~10% for the next level.',
  variants: PYRAMID_VARIANTS,
  buildVariant(v) {
    const lv = trophicTransfer(v.base, 3, 0.1);
    return {
      ...this,
      prompt: `Producers capture {proven:${v.base.toLocaleString('en-US')}\\text{ kJ}}. Track 10% transfer across 4 trophic levels.`,
      steps: [
        {
          id: 'loss',
          label: 'Each trophic jump loses ~90% as respiration heat and uneaten waste',
          math: `${v.base.toLocaleString('en-US')}\\text{ kJ} \\times 0.10 = {given:${lv[1].toLocaleString('en-US')}\\text{ kJ (herbivores)}}`,
          reason: 'Living animals spend most food energy moving and staying warm.',
          caption: 'Only one tenth builds new herbivore biomass.',
        },
        {
          id: 'apex',
          kind: 'answer',
          label: 'After three 10% steps, only 0.1% reaches the apex predator',
          math: `${v.base.toLocaleString('en-US')} \\rightarrow ${lv[1].toLocaleString('en-US')} \\rightarrow ${lv[2].toLocaleString('en-US')} \\rightarrow {proven:${lv[3].toLocaleString('en-US')}\\text{ kJ}}`,
          reason: 'After 4–5 steps, too little energy remains to support another predator tier.',
          caption: `Only ${lv[3]} kilojoules reach the apex level, explaining why food chains stay short.`,
        },
      ],
      renderDiagram(pose) {
        return drawEcologyPyramid({
          ariaLabel: `Trophic energy pyramid starting from ${v.base} kJ`,
          banner: 'ONLY ~10% TRANSFERS UP EACH TROPHIC LEVEL',
          badges: [{ text: `Apex gets ${lv[3].toLocaleString('en-US')} kJ (0.1%)`, role: 'moves' }],
          tiers: [
            { label: 'Producers', energy: `${lv[0].toLocaleString('en-US')} kJ`, width: 320, role: 'proven' },
            { label: 'Primary', energy: `${lv[1].toLocaleString('en-US')} kJ`, width: 228, role: 'given' },
            { label: 'Secondary', energy: `${lv[2].toLocaleString('en-US')} kJ`, width: 152, role: 'stays' },
            { label: 'Apex', energy: `${lv[3].toLocaleString('en-US')} kJ`, width: 98, role: 'moves' },
          ],
        }, pose);
      },
    };
  },
  steps: [],
};
Object.assign(bio15EnergyPyramid, bio15EnergyPyramid.buildVariant(PYRAMID_VARIANTS[0]));

const bio15Eutrophication = {
  id: 'bio15-eutrophication',
  subject: 'biology',
  kind: 'example',
  chapter: 15,
  sectionCode: '15.3',
  kicker: 'Ch 15 · Ecosystem Cascade',
  title: 'Eutrophication: how excess fertiliser suffocates lake fish',
  prompt: 'Trace nitrate runoff from farm fields into a freshwater pond.',
  sayBack: 'Fertilisers do not poison fish directly: they trigger an algal bloom that blocks light, kills underwater plants, and fuels aerobic bacteria that drain dissolved oxygen.',
  steps: [
    {
      id: 'bloom',
      label: 'Nitrate runoff triggers an algal bloom blocking underwater sunlight',
      math: '{given:\\text{Excess NO}_3^-} \\rightarrow \\text{Algal bloom} \\rightarrow \\text{Submerged plants die}',
      reason: 'Dense surface algae shade rooted water plants below.',
      caption: 'Without light, submerged plants cannot photosynthesise and die.',
    },
    {
      id: 'decomposers',
      kind: 'answer',
      label: 'Aerobic decomposer bacteria multiply and consume dissolved O₂',
      math: '\\text{Dead plants} \\rightarrow {moves:\\text{Bacteria respire O}_2} \\rightarrow {proven:\\text{Anoxic water -> fish die}}',
      reason: 'Bacterial respiration strips oxygen from the lake until fish suffocate.',
      caption: 'The oxygen crash comes from decomposer respiration, not from fertiliser toxicity.',
    },
  ],
  renderDiagram(pose) {
    return drawFeedbackLoop({
      ariaLabel: 'Eutrophication causal cascade from nitrate runoff to oxygen crash',
      banner: 'EUTROPHICATION: BACTERIAL RESPIRATION DRAINS O₂',
      badges: [{ text: 'Oxygen crash kills fish, not nitrate poison', role: 'moves' }],
      setpoint: 'Lake O₂ crashes',
      highBranch: 'Runoff -> Algal bloom -> Shades & kills plants',
      lowBranch: 'Decomposer bacteria respire -> Fish suffocate',
    }, pose);
  },
};

const bio15FoodArrowTrap = {
  id: 'bio15-food-arrow-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 15,
  sectionCode: '15.1',
  kicker: 'Ch 15 · Watch Out',
  title: 'Food-chain arrows point in the direction of ENERGY FLOW',
  ctaLabel: 'Fix the arrow direction',
  prompt: 'Connect {proven:Grass}, {given:Rabbit}, and {moves:Fox} with food-chain arrows.',
  sayBack: 'Read every food-chain arrow as "gives energy to" (Grass → Rabbit → Fox), never "eats".',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: drawing Fox → Rabbit to mean "fox eats rabbit"',
      math: '\\text{Fox} \\rightarrow \\text{Rabbit} \\quad {moves:\\text{(BACKWARDS)}}',
      reason: 'That backwards arrow claims energy flows out of the fox into the rabbit.',
      caption: 'Food-chain arrows track chemical energy, not hunting direction.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Point every arrow from eaten organism into the consumer',
      math: '{proven:\\text{Grass}} \\rightarrow {given:\\text{Rabbit}} \\rightarrow {moves:\\text{Fox}}',
      reason: 'Read each arrow aloud as "passes energy to".',
      caption: 'Chemical energy moves from grass into rabbit and onward into fox.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Food chain energy flow Grass to Rabbit to Fox',
      banner: 'ARROWS MEAN "PASSES ENERGY TO" (NEVER "EATS")',
      badges: [{ text: 'Grass -> Rabbit -> Fox', role: 'proven' }],
      bars: [
        { label: 'Correct flow', segments: [{ weight: 4, label: 'Grass ->', role: 'proven' }, { weight: 3, label: 'Rabbit ->', role: 'given' }, { weight: 3, label: 'Fox', role: 'moves' }] },
      ],
    }, pose);
  },
};

const bio15NitrogenStomataTrap = {
  id: 'bio15-nitrogen-stomata-trap',
  subject: 'biology',
  kind: 'mistake',
  chapter: 15,
  sectionCode: '15.2',
  kicker: 'Ch 15 · Watch Out',
  title: 'Plants take nitrates via roots — NEVER N₂ gas through leaves',
  ctaLabel: 'Trace the nitrogen cycle path into plants',
  prompt: 'Air is {given:78\\%\\text{ N}_2\\text{ gas}}, yet crops starve without nitrogen-fixing bacteria or soil nitrates.',
  sayBack: 'The N≡N triple bond is too strong for plants to break; soil bacteria or lightning must fix N₂ into soluble nitrate ions (NO₃⁻) absorbed by roots.',
  steps: [
    {
      id: 'trap',
      kind: 'mistake',
      label: 'Tempting mistake: thinking leaves absorb N₂ gas like CO₂',
      math: '\\text{Stomata} \\neq {moves:\\text{N}_2\\text{ nitrogen fixation}}',
      reason: 'N₂ diffuses in and right back out of leaves completely unreacted.',
      caption: 'Plant enzymes cannot snap the triple covalent bond of N₂.',
    },
    {
      id: 'fix',
      kind: 'answer',
      label: 'Bacteria fix N₂ into soil nitrates (NO₃⁻) absorbed by root hairs',
      math: '\\text{Air N}_2 \\xrightarrow{\\text{bacteria}} \\text{Soil NO}_3^- \\xrightarrow{\\text{roots}} {proven:\\text{Plant amino acids}}',
      reason: 'Active transport in root hairs pulls nitrates up to build plant proteins.',
      caption: 'Nitrogen enters living food webs through soil microbes and roots.',
    },
  ],
  renderDiagram(pose) {
    return drawBarModel({
      ariaLabel: 'Nitrogen fixation by bacteria into soil nitrates for plant roots',
      banner: 'ROOTS ABSORB NO₃⁻ · LEAVES CANNOT USE AIR N₂',
      badges: [{ text: 'N₂ -> bacteria -> NO₃⁻ -> roots -> protein', role: 'proven' }],
      bars: [
        { label: 'Nitrogen path', segments: [{ weight: 3, label: 'Air N₂', role: 'given' }, { weight: 3, label: 'Bacteria -> NO₃⁻', role: 'stays' }, { weight: 4, label: 'Roots -> Amino acids', role: 'proven' }] },
      ],
    }, pose);
  },
};

export const BOARDS = {
  'bio11-codon-translate': bio11CodonTranslate,
  'bio11-chargaff': bio11Chargaff,
  'bio11-silent-mutation-trap': bio11SilentMutationTrap,
  'bio11-gene-leaves-trap': bio11GeneLeavesTrap,
  'bio12-mitosis-meiosis': bio12MitosisMeiosis,
  'bio12-92-chromosomes-trap': bio12NinetyTwoTrap,
  'bio13-punnett-mono': bio13PunnettMono,
  'bio13-abo-codom': bio13AboCodom,
  'bio13-dominant-common-trap': bio13DominantCommonTrap,
  'bio14-selection-filter': bio14SelectionFilter,
  'bio14-trying-adapt-trap': bio14TryingAdaptTrap,
  'bio15-energy-pyramid': bio15EnergyPyramid,
  'bio15-eutrophication': bio15Eutrophication,
  'bio15-food-arrow-trap': bio15FoodArrowTrap,
  'bio15-nitrogen-stomata-trap': bio15NitrogenStomataTrap,
};
