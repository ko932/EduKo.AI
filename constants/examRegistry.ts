import { EXAM_PAPERS, INDIAN_EXAMS } from '../constants';

export interface ExamPaperConfig {
  id: string;
  subjectId: string;
  label: string;
  shortLabel: string;
  description: string;
  /** Official question count when verified (undefined if pattern varies or unconfigured) */
  questions?: number;
  /** Official maximum marks when verified */
  maxMarks?: number;
  /** Official duration in minutes when verified */
  durationMinutes?: number;
  /** Official positive marks per correct answer when uniform */
  positiveMark?: number;
  /** Official negative mark deduction per wrong answer (positive magnitude, e.g. 1 for -1) */
  negativeMark?: number;
  /** Optional academy IDs this paper applies to (omitted = applies to all academies) */
  academies?: string[];
  /** Optional sub-topics covered under this paper */
  topics?: string[];
  /** Default practice drill question count for AI-generated mock sessions */
  defaultDrillQuestions: number;
}

export interface ExamAcademyConfig {
  id: string;
  label: string;
  shortLabel: string;
  description: string;
  note?: string;
}

export interface FlashcardPackConfig {
  id: string;
  subjectId: string;
  subject: string;
  topic: string;
  description: string;
  color: string;
  academies?: string[];
}

export interface ExamPYQPaperConfig {
  id: string;
  name: string;
  subjectId: string;
  academies?: string[];
  paperType: 'Subject Paper' | 'Combined Paper' | 'Stage Paper';
}

export interface ExamConfig {
  id: string;
  name: string;
  shortName: string;
  category: string;
  hasVerifiedPattern: boolean;
  stageLabel?: string;
  markingNote?: string;
  academies?: ExamAcademyConfig[];
  subjects: Array<{
    id: string;
    label: string;
    academies?: string[];
  }>;
  papers: ExamPaperConfig[];
  combinedMockLabel: string;
  combinedMockDescription: string;
  flashcardPacks: FlashcardPackConfig[];
  pyqPapers: ExamPYQPaperConfig[];
}

const normalizeKey = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

const ALIAS_TO_NAME: Record<string, string> = {
  cds: 'CDS',
  combined_defence_services: 'CDS',
  cds_ima: 'CDS',
  cds_ina: 'CDS',
  cds_afa: 'CDS',
  cds_ota: 'CDS',
  nda: 'NDA',
  nda_na: 'NDA',
  afcat: 'AFCAT',
  upsc: 'UPSC CSE (IAS/IPS)',
  upsc_cse: 'UPSC CSE (IAS/IPS)',
  upsc_cse_ias_ips: 'UPSC CSE (IAS/IPS)',
  ias: 'UPSC CSE (IAS/IPS)',
  ips: 'UPSC CSE (IAS/IPS)',
  jee: 'JEE Main',
  jee_main: 'JEE Main',
  jee_mains: 'JEE Main',
  jee_advanced: 'JEE Advanced',
  jee_adv: 'JEE Advanced',
  neet: 'NEET UG',
  neet_ug: 'NEET UG',
  aiims_neet: 'AIIMS (NEET)',
  neet_pg: 'NEET PG',
  ssc_cgl: 'SSC CGL',
  cgl: 'SSC CGL',
  ssc_chsl: 'SSC CHSL',
  chsl: 'SSC CHSL',
  ibps_po: 'IBPS PO',
  ibps_clerk: 'IBPS Clerk',
  sbi_po: 'SBI PO',
  sbi_clerk: 'SBI Clerk',
  rbi_grade_b: 'RBI Grade B',
  rrb_ntpc: 'RRB NTPC',
  gate: 'GATE',
  bitsat: 'BITSAT',
  cat: 'CAT',
  clat: 'CLAT',
  cuet: 'CUET',
  ugc_net: 'UGC NET',
  uppsc: 'UPPSC',
  bpsc: 'BPSC',
  mpsc: 'MPSC',
  state_psc: 'UPPSC',
};

export function resolveCanonicalExamName(rawExam?: string | null): string {
  const cleaned = (rawExam || '').trim();
  if (!cleaned || cleaned.toLowerCase() === 'all exams') return 'JEE Main';
  const exact = INDIAN_EXAMS.find((e) => e.toLowerCase() === cleaned.toLowerCase());
  if (exact) return exact;
  const key = normalizeKey(cleaned);
  if (ALIAS_TO_NAME[key]) return ALIAS_TO_NAME[key];
  // Partial safe match for common exam labels stored inside mockAttempts
  for (const [alias, target] of Object.entries(ALIAS_TO_NAME)) {
    if (key.startsWith(`${alias}_`) || key === alias) return target;
  }
  const fuzzy = INDIAN_EXAMS.find((e) => {
    const ek = normalizeKey(e);
    return key === ek || key.startsWith(`${ek}_`);
  });
  return fuzzy || cleaned;
}

export function normalizeExamId(rawExam?: string | null): string {
  const canonical = resolveCanonicalExamName(rawExam);
  return normalizeKey(canonical) || 'jee_main';
}

export function formatDuration(minutes?: number): string {
  if (!minutes || minutes <= 0) return 'Timed';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs} ${hrs === 1 ? 'Hour' : 'Hours'}`;
  return `${mins} Mins`;
}

export function getOfficialMarkScheme(paper: Pick<ExamPaperConfig, 'questions' | 'maxMarks' | 'positiveMark' | 'negativeMark'>): {
  positive: number;
  negative: number;
} {
  if (typeof paper.positiveMark === 'number' && typeof paper.negativeMark === 'number') {
    return { positive: paper.positiveMark, negative: paper.negativeMark };
  }
  if (paper.questions && paper.maxMarks && paper.questions > 0) {
    const positive = Number((paper.maxMarks / paper.questions).toFixed(4));
    const negative =
      typeof paper.negativeMark === 'number'
        ? paper.negativeMark
        : 0;
    return { positive, negative };
  }
  return { positive: 1, negative: 0 };
}

const VERIFIED_EXAMS: Record<string, ExamConfig> = {
  cds: {
    id: 'cds',
    name: 'CDS',
    shortName: 'CDS',
    category: 'Defence',
    hasVerifiedPattern: true,
    stageLabel: 'Written Examination (UPSC)',
    markingNote: '1/3rd negative marking per incorrect response. No penalty for unanswered questions.',
    academies: [
      {
        id: 'IMA',
        label: 'IMA (Indian Military Academy)',
        shortLabel: 'IMA',
        description: 'English, General Knowledge & Elementary Mathematics (3 Papers)',
      },
      {
        id: 'INA',
        label: 'INA (Indian Naval Academy)',
        shortLabel: 'INA',
        description: 'English, General Knowledge & Elementary Mathematics (3 Papers)',
      },
      {
        id: 'AFA',
        label: 'AFA (Air Force Academy)',
        shortLabel: 'AFA',
        description: 'English, General Knowledge & Elementary Mathematics (3 Papers)',
      },
      {
        id: 'OTA',
        label: 'OTA (Officers Training Academy)',
        shortLabel: 'OTA',
        description: 'English & General Knowledge only (No Elementary Mathematics)',
        note: 'OTA candidates do NOT take Elementary Mathematics.',
      },
    ],
    subjects: [
      { id: 'english', label: 'English' },
      { id: 'general_knowledge', label: 'General Knowledge' },
      { id: 'elementary_mathematics', label: 'Elementary Mathematics', academies: ['IMA', 'INA', 'AFA'] },
      { id: 'history', label: 'History' },
      { id: 'geography', label: 'Geography' },
      { id: 'polity', label: 'Polity' },
      { id: 'science', label: 'General Science' },
      { id: 'current_affairs', label: 'Current Affairs' },
    ],
    papers: [
      {
        id: 'cds_english',
        subjectId: 'english',
        label: 'English',
        shortLabel: 'English',
        description: 'Spotting errors, reading comprehension, synonyms/antonyms, idioms, and sentence arrangement.',
        questions: 120,
        maxMarks: 100,
        durationMinutes: 120,
        positiveMark: 100 / 120,
        negativeMark: 100 / 360,
        topics: ['Spotting Errors', 'Vocabulary', 'Comprehension', 'Ordering of Sentences', 'Idioms & Phrases'],
        defaultDrillQuestions: 15,
      },
      {
        id: 'cds_gk',
        subjectId: 'general_knowledge',
        label: 'General Knowledge',
        shortLabel: 'General Knowledge',
        description: 'History, Geography, Indian Polity, Economics, General Science, Defence & Current Affairs.',
        questions: 120,
        maxMarks: 100,
        durationMinutes: 120,
        positiveMark: 100 / 120,
        negativeMark: 100 / 360,
        topics: ['History', 'Geography', 'Polity', 'General Science', 'Economics', 'Current Affairs'],
        defaultDrillQuestions: 15,
      },
      {
        id: 'cds_maths',
        subjectId: 'elementary_mathematics',
        label: 'Elementary Mathematics',
        shortLabel: 'Elementary Maths',
        description: 'Arithmetic, Algebra, Trigonometry, Geometry, Mensuration, and Statistics (IMA/INA/AFA only).',
        questions: 100,
        maxMarks: 100,
        durationMinutes: 120,
        positiveMark: 1,
        negativeMark: 1 / 3,
        academies: ['IMA', 'INA', 'AFA'],
        topics: ['Arithmetic', 'Algebra', 'Trigonometry', 'Geometry', 'Mensuration', 'Statistics'],
        defaultDrillQuestions: 15,
      },
    ],
    combinedMockLabel: 'CDS Full Combined Mock',
    combinedMockDescription: 'Multi-section mock matching your selected academy’s compulsory papers.',
    flashcardPacks: [
      { id: 'cds_eng', subjectId: 'english', subject: 'English', topic: 'Idioms, Phrasal Verbs & Grammar Rules', description: 'High-frequency CDS vocabulary & spotting errors rules.', color: 'cyan' },
      { id: 'cds_hist', subjectId: 'history', subject: 'History', topic: 'Modern Indian Freedom Movement & Ancient India', description: 'Chronology, acts, governor-generals & battles.', color: 'amber' },
      { id: 'cds_geo', subjectId: 'geography', subject: 'Geography', topic: 'Indian Rivers, Passes, Soils & Climatology', description: 'Physical geography & map-based defence facts.', color: 'emerald' },
      { id: 'cds_pol', subjectId: 'polity', subject: 'Polity', topic: 'Indian Constitution, Articles & Amendments', description: 'Fundamental rights, Parliament & defence schedules.', color: 'blue' },
      { id: 'cds_sci', subjectId: 'science', subject: 'General Science', topic: 'NCERT Physics, Chemistry & Biology Essentials', description: 'Class 9–10 concept recall asked directly in CDS GK.', color: 'purple' },
      { id: 'cds_ca', subjectId: 'current_affairs', subject: 'Current Affairs', topic: 'Defence Exercises, Missiles & Awards', description: 'Tri-service exercises, summits & national honours.', color: 'rose' },
      { id: 'cds_math', subjectId: 'elementary_mathematics', subject: 'Elementary Mathematics', topic: 'Trigonometry, Geometry & Mensuration Identities', description: 'Fast formulas for IMA, INA & AFA aspirants.', color: 'indigo', academies: ['IMA', 'INA', 'AFA'] },
    ],
    pyqPapers: [
      { id: 'cds_pyq_eng', name: 'Paper 1: English', subjectId: 'english', paperType: 'Subject Paper' },
      { id: 'cds_pyq_gk', name: 'Paper 2: General Knowledge', subjectId: 'general_knowledge', paperType: 'Subject Paper' },
      { id: 'cds_pyq_math', name: 'Paper 3: Elementary Mathematics', subjectId: 'elementary_mathematics', academies: ['IMA', 'INA', 'AFA'], paperType: 'Subject Paper' },
    ],
  },

  nda: {
    id: 'nda',
    name: 'NDA',
    shortName: 'NDA',
    category: 'Defence',
    hasVerifiedPattern: true,
    stageLabel: 'Written Examination (UPSC)',
    markingNote: '1/3rd negative marking per wrong answer (Maths: +2.5 / -0.83, GAT: +4 / -1.33).',
    subjects: [
      { id: 'mathematics', label: 'Mathematics' },
      { id: 'gat_english', label: 'English (GAT)' },
      { id: 'gat_gk', label: 'General Knowledge (GAT)' },
    ],
    papers: [
      {
        id: 'nda_math',
        subjectId: 'mathematics',
        label: 'Mathematics',
        shortLabel: 'Mathematics',
        description: 'Algebra, Matrices, Trigonometry, Analytical Geometry, Calculus, Vectors & Statistics.',
        questions: 120,
        maxMarks: 300,
        durationMinutes: 150,
        positiveMark: 2.5,
        negativeMark: 2.5 / 3,
        topics: ['Calculus', 'Algebra', 'Trigonometry', 'Matrices', 'Vectors & 3D'],
        defaultDrillQuestions: 15,
      },
      {
        id: 'nda_gat',
        subjectId: 'gat_gk',
        label: 'General Ability Test (GAT)',
        shortLabel: 'GAT',
        description: 'English (50 Qs) + Physics, Chemistry, General Science, History, Geography & Current Events (100 Qs).',
        questions: 150,
        maxMarks: 600,
        durationMinutes: 150,
        positiveMark: 4,
        negativeMark: 4 / 3,
        topics: ['English', 'Physics', 'Chemistry', 'History', 'Geography', 'Current Events'],
        defaultDrillQuestions: 15,
      },
    ],
    combinedMockLabel: 'NDA Full Combined Mock',
    combinedMockDescription: 'Mathematics + General Ability Test combined under official UPSC marking.',
    flashcardPacks: [
      { id: 'nda_m', subjectId: 'mathematics', subject: 'Mathematics', topic: 'Trigonometry, Matrices & Calculus Formulas', description: 'Speed recall for Paper I.', color: 'cyan' },
      { id: 'nda_e', subjectId: 'gat_english', subject: 'English (GAT)', topic: 'Synonyms, Antonyms & Error Spotting', description: '200 marks English section booster.', color: 'blue' },
      { id: 'nda_gk', subjectId: 'gat_gk', subject: 'General Knowledge (GAT)', topic: 'Physics Laws, History & Geography', description: 'Core NCERT recall for GAT.', color: 'emerald' },
    ],
    pyqPapers: [
      { id: 'nda_pyq_1', name: 'Paper 1: Mathematics', subjectId: 'mathematics', paperType: 'Subject Paper' },
      { id: 'nda_pyq_2', name: 'Paper 2: General Ability Test (GAT)', subjectId: 'gat_gk', paperType: 'Subject Paper' },
    ],
  },

  afcat: {
    id: 'afcat',
    name: 'AFCAT',
    shortName: 'AFCAT',
    category: 'Defence',
    hasVerifiedPattern: true,
    stageLabel: 'Online Written Test',
    markingNote: '+3 marks per correct answer, -1 mark per incorrect answer.',
    subjects: [
      { id: 'general_awareness', label: 'General Awareness' },
      { id: 'verbal_ability', label: 'Verbal Ability' },
      { id: 'numerical_ability', label: 'Numerical Ability' },
      { id: 'reasoning', label: 'Reasoning & Military Aptitude' },
    ],
    papers: [
      {
        id: 'afcat_ga',
        subjectId: 'general_awareness',
        label: 'General Awareness',
        shortLabel: 'Gen Awareness',
        description: 'History, Geography, Civics, Politics, Current Affairs, Defence & Sports.',
        questions: 25,
        maxMarks: 75,
        durationMinutes: 30,
        positiveMark: 3,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'afcat_va',
        subjectId: 'verbal_ability',
        label: 'Verbal Ability',
        shortLabel: 'Verbal',
        description: 'Comprehension, Error Detection, Sentence Completion, Synonyms & Idioms.',
        questions: 30,
        maxMarks: 90,
        durationMinutes: 35,
        positiveMark: 3,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'afcat_na',
        subjectId: 'numerical_ability',
        label: 'Numerical Ability',
        shortLabel: 'Numerical',
        description: 'Decimal, Time & Work, Average, Profit & Loss, Ratio, Simple Interest & Time-Distance.',
        questions: 20,
        maxMarks: 60,
        durationMinutes: 25,
        positiveMark: 3,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'afcat_lr',
        subjectId: 'reasoning',
        label: 'Reasoning & Military Aptitude',
        shortLabel: 'Reasoning',
        description: 'Verbal Skills and Spatial Ability, Venn Diagrams, Odd One Out & Coding.',
        questions: 25,
        maxMarks: 75,
        durationMinutes: 30,
        positiveMark: 3,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
    ],
    combinedMockLabel: 'AFCAT Full Combined Mock',
    combinedMockDescription: 'Official 100 Qs · 300 Marks · 2 Hours structure (+3 / -1 marking).',
    flashcardPacks: [
      { id: 'afcat_p1', subjectId: 'general_awareness', subject: 'General Awareness', topic: 'IAF Ranks, Commands & Defence Trivia', description: 'Must-know Air Force & static GK.', color: 'cyan' },
      { id: 'afcat_p2', subjectId: 'verbal_ability', subject: 'Verbal Ability', topic: 'High-Yield Idioms & Antonyms', description: 'Fast English scoring deck.', color: 'blue' },
      { id: 'afcat_p3', subjectId: 'numerical_ability', subject: 'Numerical Ability', topic: 'Arithmetic Shortcuts & Formulas', description: 'Time-saving quantitative tricks.', color: 'emerald' },
      { id: 'afcat_p4', subjectId: 'reasoning', subject: 'Reasoning & Military Aptitude', topic: 'Pattern & Spatial Aptitude Rules', description: 'Visual logic cues.', color: 'purple' },
    ],
    pyqPapers: [
      { id: 'afcat_pyq_1', name: 'AFCAT General Test', subjectId: 'general_awareness', paperType: 'Combined Paper' },
      { id: 'afcat_pyq_2', name: 'EKT (Engineering Knowledge Test)', subjectId: 'numerical_ability', paperType: 'Subject Paper' },
    ],
  },

  upsc_cse_ias_ips: {
    id: 'upsc_cse_ias_ips',
    name: 'UPSC CSE (IAS/IPS)',
    shortName: 'UPSC CSE',
    category: 'Civil Services',
    hasVerifiedPattern: true,
    stageLabel: 'Preliminary Examination',
    markingNote: '1/3rd negative marking per incorrect answer. CSAT Paper II is qualifying (33%).',
    subjects: [
      { id: 'history', label: 'History & Culture' },
      { id: 'polity', label: 'Indian Polity' },
      { id: 'geography', label: 'Geography & Environment' },
      { id: 'economy', label: 'Economy' },
      { id: 'science_tech', label: 'Science & Tech' },
      { id: 'csat', label: 'CSAT Aptitude' },
    ],
    papers: [
      {
        id: 'upsc_gs1',
        subjectId: 'polity',
        label: 'GS Paper I (Prelims)',
        shortLabel: 'GS Paper I',
        description: 'History, Geography, Polity, Economy, Environment, Science & Current Events.',
        questions: 100,
        maxMarks: 200,
        durationMinutes: 120,
        positiveMark: 2,
        negativeMark: 2 / 3,
        topics: ['History', 'Polity', 'Geography', 'Environment', 'Economy', 'Science & Tech'],
        defaultDrillQuestions: 15,
      },
      {
        id: 'upsc_csat',
        subjectId: 'csat',
        label: 'CSAT Paper II (Prelims)',
        shortLabel: 'CSAT Paper II',
        description: 'Comprehension, Logical Reasoning, Quantitative Aptitude & Data Interpretation.',
        questions: 80,
        maxMarks: 200,
        durationMinutes: 120,
        positiveMark: 2.5,
        negativeMark: 2.5 / 3,
        topics: ['Comprehension', 'Logical Reasoning', 'Numeracy', 'Data Interpretation'],
        defaultDrillQuestions: 15,
      },
    ],
    combinedMockLabel: 'UPSC Prelims Combined Mock',
    combinedMockDescription: 'Balanced GS Paper I + CSAT Paper II diagnostic simulation.',
    flashcardPacks: [
      { id: 'upsc_pol', subjectId: 'polity', subject: 'Indian Polity', topic: 'Articles, Schedules & Constitutional Bodies', description: 'Laxmikanth high-yield active recall.', color: 'cyan' },
      { id: 'upsc_hist', subjectId: 'history', subject: 'History & Culture', topic: 'Freedom Struggle, Art & Architecture', description: 'Spectrum & Nitin Singhania core points.', color: 'amber' },
      { id: 'upsc_geo', subjectId: 'geography', subject: 'Geography & Environment', topic: 'National Parks, Treaties & Climate', description: 'Static + dynamic environment cues.', color: 'emerald' },
      { id: 'upsc_econ', subjectId: 'economy', subject: 'Economy', topic: 'Monetary Policy, Budget & Inflation Terms', description: 'Core macroeconomics for Prelims.', color: 'blue' },
      { id: 'upsc_sci', subjectId: 'science_tech', subject: 'Science & Tech', topic: 'Space, Biotech & Emerging Tech', description: 'ISRO missions & biotech basics.', color: 'purple' },
    ],
    pyqPapers: [
      { id: 'upsc_pyq_1', name: 'GS Paper 1 (Prelims)', subjectId: 'polity', paperType: 'Stage Paper' },
      { id: 'upsc_pyq_2', name: 'GS Paper 2 (CSAT)', subjectId: 'csat', paperType: 'Stage Paper' },
      { id: 'upsc_pyq_3', name: 'GS Mains 1: Culture & History', subjectId: 'history', paperType: 'Subject Paper' },
      { id: 'upsc_pyq_4', name: 'GS Mains 2: Polity & Governance', subjectId: 'polity', paperType: 'Subject Paper' },
    ],
  },

  jee_main: {
    id: 'jee_main',
    name: 'JEE Main',
    shortName: 'JEE Main',
    category: 'Engineering',
    hasVerifiedPattern: true,
    stageLabel: 'Paper 1 (B.E./B.Tech — NTA)',
    markingNote: '+4 marks per correct answer, -1 mark per wrong answer.',
    subjects: [
      { id: 'physics', label: 'Physics' },
      { id: 'chemistry', label: 'Chemistry' },
      { id: 'mathematics', label: 'Mathematics' },
    ],
    papers: [
      {
        id: 'jee_phy',
        subjectId: 'physics',
        label: 'Physics',
        shortLabel: 'Physics',
        description: 'Mechanics, Electrodynamics, Optics, Modern Physics & Thermodynamics.',
        questions: 25,
        maxMarks: 100,
        durationMinutes: 60,
        positiveMark: 4,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'jee_chem',
        subjectId: 'chemistry',
        label: 'Chemistry',
        shortLabel: 'Chemistry',
        description: 'Physical, Organic, and Inorganic Chemistry aligned to NTA syllabus.',
        questions: 25,
        maxMarks: 100,
        durationMinutes: 60,
        positiveMark: 4,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'jee_math',
        subjectId: 'mathematics',
        label: 'Mathematics',
        shortLabel: 'Mathematics',
        description: 'Calculus, Coordinate Geometry, Algebra, Matrices, Vectors & Probability.',
        questions: 25,
        maxMarks: 100,
        durationMinutes: 60,
        positiveMark: 4,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
    ],
    combinedMockLabel: 'JEE Main Full PCM Mock',
    combinedMockDescription: 'Official 75 Qs · 300 Marks · 3 Hours blueprint (+4 / -1 marking).',
    flashcardPacks: [
      { id: 'jee_p', subjectId: 'physics', subject: 'Physics', topic: 'Mechanics, Rotational Motion & Optics', description: 'Must-know JEE formulas & derivations.', color: 'cyan' },
      { id: 'jee_c', subjectId: 'chemistry', subject: 'Chemistry', topic: 'Named Reactions & Coordination Chemistry', description: 'High-scoring Organic & Inorganic deck.', color: 'emerald' },
      { id: 'jee_m', subjectId: 'mathematics', subject: 'Mathematics', topic: 'Integration, Conics & Probability', description: 'Quick JEE Main identity recall.', color: 'indigo' },
    ],
    pyqPapers: [
      { id: 'jee_pyq_1', name: 'Paper 1 (B.E./B.Tech) - Shift 1', subjectId: 'physics', paperType: 'Combined Paper' },
      { id: 'jee_pyq_2', name: 'Paper 1 (B.E./B.Tech) - Shift 2', subjectId: 'chemistry', paperType: 'Combined Paper' },
      { id: 'jee_pyq_3', name: 'Paper 2A (B.Arch)', subjectId: 'mathematics', paperType: 'Stage Paper' },
    ],
  },

  jee_advanced: {
    id: 'jee_advanced',
    name: 'JEE Advanced',
    shortName: 'JEE Adv',
    category: 'Engineering',
    hasVerifiedPattern: true,
    stageLabel: 'Paper 1 & Paper 2 (IIT)',
    markingNote: 'Marks and negative marking vary slightly by year and question type.',
    subjects: [
      { id: 'physics', label: 'Physics' },
      { id: 'chemistry', label: 'Chemistry' },
      { id: 'mathematics', label: 'Mathematics' },
    ],
    papers: [
      { id: 'jeea_phy', subjectId: 'physics', label: 'Physics', shortLabel: 'Physics', description: 'Multi-concept IIT Advanced problems.', durationMinutes: 60, defaultDrillQuestions: 12 },
      { id: 'jeea_chem', subjectId: 'chemistry', label: 'Chemistry', shortLabel: 'Chemistry', description: 'Advanced reaction mechanisms & physical problems.', durationMinutes: 60, defaultDrillQuestions: 12 },
      { id: 'jeea_math', subjectId: 'mathematics', label: 'Mathematics', shortLabel: 'Mathematics', description: 'Proof-inspired algebra, calculus & geometry.', durationMinutes: 60, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'JEE Advanced Combined PCM Mock',
    combinedMockDescription: 'Challenging multi-concept mock across Physics, Chemistry & Mathematics.',
    flashcardPacks: [
      { id: 'jeea_p', subjectId: 'physics', subject: 'Physics', topic: 'Electromagnetism & Rigid Body Tricks', description: 'Edge cases & conservation laws.', color: 'cyan' },
      { id: 'jeea_c', subjectId: 'chemistry', subject: 'Chemistry', topic: 'Stereochemistry & Reagents Matrix', description: 'Advanced reagent selectivity.', color: 'emerald' },
      { id: 'jeea_m', subjectId: 'mathematics', subject: 'Mathematics', topic: 'Inequalities, Series & Functional Equations', description: 'IIT-level problem heuristics.', color: 'purple' },
    ],
    pyqPapers: [
      { id: 'jeea_pyq_1', name: 'Paper 1', subjectId: 'physics', paperType: 'Combined Paper' },
      { id: 'jeea_pyq_2', name: 'Paper 2', subjectId: 'chemistry', paperType: 'Combined Paper' },
    ],
  },

  neet_ug: {
    id: 'neet_ug',
    name: 'NEET UG',
    shortName: 'NEET UG',
    category: 'Medical',
    hasVerifiedPattern: true,
    stageLabel: 'UG Medical Entrance (NTA)',
    markingNote: '+4 marks per correct answer, -1 mark per wrong answer.',
    subjects: [
      { id: 'physics', label: 'Physics' },
      { id: 'chemistry', label: 'Chemistry' },
      { id: 'biology', label: 'Biology (Botany & Zoology)' },
    ],
    papers: [
      {
        id: 'neet_phy',
        subjectId: 'physics',
        label: 'Physics',
        shortLabel: 'Physics',
        description: 'Kinematics, Laws of Motion, Electrostatics, Ray Optics & Semiconductors.',
        questions: 45,
        maxMarks: 180,
        durationMinutes: 45,
        positiveMark: 4,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'neet_chem',
        subjectId: 'chemistry',
        label: 'Chemistry',
        shortLabel: 'Chemistry',
        description: 'NCERT Organic, Inorganic & Physical Chemistry.',
        questions: 45,
        maxMarks: 180,
        durationMinutes: 45,
        positiveMark: 4,
        negativeMark: 1,
        defaultDrillQuestions: 12,
      },
      {
        id: 'neet_bio',
        subjectId: 'biology',
        label: 'Biology (Botany & Zoology)',
        shortLabel: 'Biology',
        description: 'Human Physiology, Genetics, Ecology, Plant Physiology & Biotechnology.',
        questions: 90,
        maxMarks: 360,
        durationMinutes: 90,
        positiveMark: 4,
        negativeMark: 1,
        defaultDrillQuestions: 15,
      },
    ],
    combinedMockLabel: 'NEET UG Full PCB Mock',
    combinedMockDescription: 'Official 180 Qs · 720 Marks · 3 Hours structure (+4 / -1 marking).',
    flashcardPacks: [
      { id: 'neet_b', subjectId: 'biology', subject: 'Biology', topic: 'NCERT Human Physiology & Genetics', description: 'Line-by-line NCERT recall.', color: 'emerald' },
      { id: 'neet_c', subjectId: 'chemistry', subject: 'Chemistry', topic: 'Organic Conversions & Periodic Trends', description: 'High-yield reagent cards.', color: 'cyan' },
      { id: 'neet_p', subjectId: 'physics', subject: 'Physics', topic: 'High-Speed Formula Revision', description: 'Numericals without lengthy derivations.', color: 'blue' },
    ],
    pyqPapers: [
      { id: 'neet_pyq_full', name: 'Full PCB Syllabus', subjectId: 'biology', paperType: 'Combined Paper' },
      { id: 'neet_pyq_p', name: 'Physics Section', subjectId: 'physics', paperType: 'Subject Paper' },
      { id: 'neet_pyq_c', name: 'Chemistry Section', subjectId: 'chemistry', paperType: 'Subject Paper' },
      { id: 'neet_pyq_b', name: 'Biology Section', subjectId: 'biology', paperType: 'Subject Paper' },
    ],
  },

  ssc_cgl: {
    id: 'ssc_cgl',
    name: 'SSC CGL',
    shortName: 'SSC CGL',
    category: 'Government',
    hasVerifiedPattern: true,
    stageLabel: 'Tier I Examination',
    markingNote: '+2 marks per correct answer, -0.50 marks per incorrect answer.',
    subjects: [
      { id: 'reasoning', label: 'General Intelligence & Reasoning' },
      { id: 'general_awareness', label: 'General Awareness' },
      { id: 'quant', label: 'Quantitative Aptitude' },
      { id: 'english', label: 'English Comprehension' },
    ],
    papers: [
      { id: 'cgl_lr', subjectId: 'reasoning', label: 'General Intelligence & Reasoning', shortLabel: 'Reasoning', description: 'Analogies, Coding, Series, Syllogism & Non-verbal Reasoning.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
      { id: 'cgl_ga', subjectId: 'general_awareness', label: 'General Awareness', shortLabel: 'Gen Awareness', description: 'History, Polity, Geography, Economy, Science & Current Affairs.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
      { id: 'cgl_q', subjectId: 'quant', label: 'Quantitative Aptitude', shortLabel: 'Quant', description: 'Arithmetic, Geometry, Trigonometry, Mensuration & DI.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
      { id: 'cgl_e', subjectId: 'english', label: 'English Comprehension', shortLabel: 'English', description: 'Grammar, Cloze Test, Idioms, Active/Passive & Vocabulary.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'SSC CGL Tier I Combined Mock',
    combinedMockDescription: 'Official 100 Qs · 200 Marks · 60 Minutes structure (+2 / -0.5 marking).',
    flashcardPacks: [
      { id: 'cgl_p1', subjectId: 'english', subject: 'English Comprehension', topic: 'One-Word Substitutions & Idioms', description: 'SSC repeated vocabulary deck.', color: 'cyan' },
      { id: 'cgl_p2', subjectId: 'quant', subject: 'Quantitative Aptitude', topic: 'Geometry Theorems & Trig Identities', description: 'Shortcut formulas for speed.', color: 'indigo' },
      { id: 'cgl_p3', subjectId: 'general_awareness', subject: 'General Awareness', topic: 'Static GK, Polity Articles & History', description: 'Frequently asked SSC facts.', color: 'amber' },
    ],
    pyqPapers: [
      { id: 'cgl_pyq_1', name: 'Tier 1 Combined Paper', subjectId: 'quant', paperType: 'Combined Paper' },
      { id: 'cgl_pyq_2', name: 'Tier 2 Quantitative & Reasoning', subjectId: 'reasoning', paperType: 'Stage Paper' },
      { id: 'cgl_pyq_3', name: 'Tier 2 English & GA', subjectId: 'english', paperType: 'Stage Paper' },
    ],
  },

  ssc_chsl: {
    id: 'ssc_chsl',
    name: 'SSC CHSL',
    shortName: 'SSC CHSL',
    category: 'Government',
    hasVerifiedPattern: true,
    stageLabel: 'Tier I Examination',
    markingNote: '+2 marks per correct answer, -0.50 marks per incorrect answer.',
    subjects: [
      { id: 'reasoning', label: 'General Intelligence' },
      { id: 'general_awareness', label: 'General Awareness' },
      { id: 'quant', label: 'Quantitative Aptitude' },
      { id: 'english', label: 'English Language' },
    ],
    papers: [
      { id: 'chsl_lr', subjectId: 'reasoning', label: 'General Intelligence', shortLabel: 'Reasoning', description: 'Logical, Verbal & Non-verbal Reasoning.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
      { id: 'chsl_ga', subjectId: 'general_awareness', label: 'General Awareness', shortLabel: 'Gen Awareness', description: 'Static GK, Polity, Geography & Current Affairs.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
      { id: 'chsl_q', subjectId: 'quant', label: 'Quantitative Aptitude', shortLabel: 'Quant', description: 'Number System, Algebra, Geometry & Arithmetic.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
      { id: 'chsl_e', subjectId: 'english', label: 'English Language', shortLabel: 'English', description: 'Error Spotting, Cloze, Synonyms & Narration.', questions: 25, maxMarks: 50, durationMinutes: 15, positiveMark: 2, negativeMark: 0.5, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'SSC CHSL Tier I Combined Mock',
    combinedMockDescription: 'Official 100 Qs · 200 Marks · 60 Minutes (+2 / -0.5 marking).',
    flashcardPacks: [
      { id: 'chsl_p1', subjectId: 'english', subject: 'English Language', topic: 'Spellings, Idioms & Grammar Rules', description: 'Fast revision for Tier I.', color: 'cyan' },
      { id: 'chsl_p2', subjectId: 'general_awareness', subject: 'General Awareness', topic: 'Awards, Folk Dances & Polity', description: 'High-yield CHSL static GK.', color: 'emerald' },
    ],
    pyqPapers: [
      { id: 'chsl_pyq_1', name: 'Tier 1 Combined Paper', subjectId: 'quant', paperType: 'Combined Paper' },
      { id: 'chsl_pyq_2', name: 'Tier 2 Objective Paper', subjectId: 'english', paperType: 'Stage Paper' },
    ],
  },

  ibps_po: {
    id: 'ibps_po',
    name: 'IBPS PO',
    shortName: 'IBPS PO',
    category: 'Banking',
    hasVerifiedPattern: true,
    stageLabel: 'Preliminary Examination',
    markingNote: '+1 mark per correct answer, -0.25 marks per incorrect answer.',
    subjects: [
      { id: 'english', label: 'English Language' },
      { id: 'quant', label: 'Quantitative Aptitude' },
      { id: 'reasoning', label: 'Reasoning Ability' },
    ],
    papers: [
      { id: 'ibps_e', subjectId: 'english', label: 'English Language', shortLabel: 'English', description: 'Reading comprehension, para jumbles & error detection.', questions: 30, maxMarks: 30, durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
      { id: 'ibps_q', subjectId: 'quant', label: 'Quantitative Aptitude', shortLabel: 'Quant', description: 'DI, Number Series, Quadratic Equations & Arithmetic.', questions: 35, maxMarks: 35, durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
      { id: 'ibps_r', subjectId: 'reasoning', label: 'Reasoning Ability', shortLabel: 'Reasoning', description: 'Puzzles, Seating Arrangement, Syllogism & Inequalities.', questions: 35, maxMarks: 35, durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'IBPS PO Prelims Combined Mock',
    combinedMockDescription: 'Official 100 Qs · 100 Marks · 60 Minutes (+1 / -0.25 marking).',
    flashcardPacks: [
      { id: 'ibps_p1', subjectId: 'quant', subject: 'Quantitative Aptitude', topic: 'DI Percentages, Ratios & Squares', description: 'Calculation speed deck.', color: 'cyan' },
      { id: 'ibps_p2', subjectId: 'reasoning', subject: 'Reasoning Ability', topic: 'Syllogism & Coding Patterns', description: 'Accuracy booster for banking.', color: 'blue' },
      { id: 'ibps_p3', subjectId: 'english', subject: 'English Language', topic: 'Banking Vocabulary & Rules', description: 'RC & cloze connectors.', color: 'emerald' },
    ],
    pyqPapers: [
      { id: 'ibps_pyq_1', name: 'Prelims Paper', subjectId: 'reasoning', paperType: 'Stage Paper' },
      { id: 'ibps_pyq_2', name: 'Mains Paper', subjectId: 'quant', paperType: 'Stage Paper' },
    ],
  },

  sbi_po: {
    id: 'sbi_po',
    name: 'SBI PO',
    shortName: 'SBI PO',
    category: 'Banking',
    hasVerifiedPattern: true,
    stageLabel: 'Preliminary Examination',
    markingNote: '+1 mark per correct answer, -0.25 marks per incorrect answer.',
    subjects: [
      { id: 'english', label: 'English Language' },
      { id: 'quant', label: 'Quantitative Aptitude' },
      { id: 'reasoning', label: 'Reasoning Ability' },
    ],
    papers: [
      { id: 'sbi_e', subjectId: 'english', label: 'English Language', shortLabel: 'English', description: 'RC, Inference, Error Spotting & Phrase Replacement.', questions: 40, maxMarks: 40, durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
      { id: 'sbi_q', subjectId: 'quant', label: 'Quantitative Aptitude', shortLabel: 'Quant', description: 'Caselet DI, Arithmetic, Series & Approximation.', questions: 30, maxMarks: 30, durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
      { id: 'sbi_r', subjectId: 'reasoning', label: 'Reasoning Ability', shortLabel: 'Reasoning', description: 'High-level Puzzles, Blood Relations & Direction Sense.', questions: 30, maxMarks: 30, durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'SBI PO Prelims Combined Mock',
    combinedMockDescription: '100 Qs · 100 Marks · 60 Minutes (+1 / -0.25 marking).',
    flashcardPacks: [
      { id: 'sbi_p1', subjectId: 'english', subject: 'English Language', topic: 'Editorial Vocab & Error Rules', description: 'SBI-level RC vocabulary.', color: 'cyan' },
      { id: 'sbi_p2', subjectId: 'quant', subject: 'Quantitative Aptitude', topic: 'Banking Arithmetic Formulas', description: 'Quick approximations & DI.', color: 'emerald' },
    ],
    pyqPapers: [
      { id: 'sbi_pyq_1', name: 'Prelims Paper', subjectId: 'reasoning', paperType: 'Stage Paper' },
      { id: 'sbi_pyq_2', name: 'Mains Paper', subjectId: 'quant', paperType: 'Stage Paper' },
    ],
  },

  gate: {
    id: 'gate',
    name: 'GATE',
    shortName: 'GATE',
    category: 'Engineering',
    hasVerifiedPattern: true,
    stageLabel: 'Graduate Aptitude Test in Engineering',
    markingNote: '1/3rd negative marking for 1-mark MCQs; 2/3rd for 2-mark MCQs.',
    subjects: [
      { id: 'general_aptitude', label: 'General Aptitude' },
      { id: 'core_engineering', label: 'Core Engineering & Mathematics' },
    ],
    papers: [
      { id: 'gate_ga', subjectId: 'general_aptitude', label: 'General Aptitude', shortLabel: 'Aptitude', description: 'Verbal, Quantitative, Analytical & Spatial Aptitude.', questions: 10, maxMarks: 15, durationMinutes: 25, defaultDrillQuestions: 10 },
      { id: 'gate_core', subjectId: 'core_engineering', label: 'Core Engineering / CS', shortLabel: 'Core Subject', description: 'Engineering Mathematics + core technical discipline.', questions: 55, maxMarks: 85, durationMinutes: 155, defaultDrillQuestions: 15 },
    ],
    combinedMockLabel: 'GATE Full Mock (65 Qs Blueprint)',
    combinedMockDescription: 'Official 65 Qs · 100 Marks · 3 Hours structure (GA + Core).',
    flashcardPacks: [
      { id: 'gate_p1', subjectId: 'core_engineering', subject: 'Core Engineering & Mathematics', topic: 'Algorithms, OS, DBMS & Discrete Math', description: 'GATE CS core recall cards.', color: 'cyan' },
      { id: 'gate_p2', subjectId: 'general_aptitude', subject: 'General Aptitude', topic: 'Probability, Permutations & Logic', description: 'High-ROI 15-mark section.', color: 'purple' },
    ],
    pyqPapers: [
      { id: 'gate_pyq_1', name: 'Core Engineering / CS', subjectId: 'core_engineering', paperType: 'Subject Paper' },
      { id: 'gate_pyq_2', name: 'General Aptitude', subjectId: 'general_aptitude', paperType: 'Subject Paper' },
    ],
  },

  cat: {
    id: 'cat',
    name: 'CAT',
    shortName: 'CAT',
    category: 'Management',
    hasVerifiedPattern: true,
    stageLabel: 'IIM Admission Test',
    markingNote: '+3 marks per correct answer, -1 mark per wrong MCQ.',
    subjects: [
      { id: 'varc', label: 'VARC (Verbal & Reading)' },
      { id: 'dilr', label: 'DILR (Data & Logic)' },
      { id: 'qa', label: 'Quantitative Aptitude' },
    ],
    papers: [
      { id: 'cat_varc', subjectId: 'varc', label: 'VARC', shortLabel: 'VARC', description: 'Reading Comprehension, Para Jumbles & Para Summary.', questions: 24, maxMarks: 72, durationMinutes: 40, positiveMark: 3, negativeMark: 1, defaultDrillQuestions: 12 },
      { id: 'cat_dilr', subjectId: 'dilr', label: 'DILR', shortLabel: 'DILR', description: 'Arrangements, Games & Tournaments, Graphs & Tables.', questions: 22, maxMarks: 66, durationMinutes: 40, positiveMark: 3, negativeMark: 1, defaultDrillQuestions: 12 },
      { id: 'cat_qa', subjectId: 'qa', label: 'Quantitative Aptitude', shortLabel: 'QA', description: 'Arithmetic, Algebra, Geometry, Number System & Modern Math.', questions: 22, maxMarks: 66, durationMinutes: 40, positiveMark: 3, negativeMark: 1, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'CAT Full Combined Mock',
    combinedMockDescription: 'VARC + DILR + QA timed mock (+3 / -1 MCQ marking).',
    flashcardPacks: [
      { id: 'cat_p1', subjectId: 'qa', subject: 'Quantitative Aptitude', topic: 'Arithmetic, Number Properties & Geometry', description: 'Speed formulas for CAT QA.', color: 'cyan' },
      { id: 'cat_p2', subjectId: 'varc', subject: 'VARC (Verbal & Reading)', topic: 'Tone, Inference & Logical Fallacies', description: 'Reading comprehension mastery.', color: 'purple' },
      { id: 'cat_p3', subjectId: 'dilr', subject: 'DILR (Data & Logic)', topic: 'Set Selection & Puzzle Heuristics', description: 'Smart DILR patterns.', color: 'amber' },
    ],
    pyqPapers: [
      { id: 'cat_pyq_1', name: 'Full Mock (VARC + DILR + QA)', subjectId: 'varc', paperType: 'Combined Paper' },
      { id: 'cat_pyq_2', name: 'VARC Section', subjectId: 'varc', paperType: 'Subject Paper' },
      { id: 'cat_pyq_3', name: 'DILR Section', subjectId: 'dilr', paperType: 'Subject Paper' },
      { id: 'cat_pyq_4', name: 'Quantitative Aptitude', subjectId: 'qa', paperType: 'Subject Paper' },
    ],
  },

  clat: {
    id: 'clat',
    name: 'CLAT',
    shortName: 'CLAT',
    category: 'Law',
    hasVerifiedPattern: true,
    stageLabel: 'UG Law Entrance',
    markingNote: '+1 mark per correct answer, -0.25 marks per incorrect answer.',
    subjects: [
      { id: 'english', label: 'English Language' },
      { id: 'current_affairs', label: 'Current Affairs & GK' },
      { id: 'legal_reasoning', label: 'Legal Reasoning' },
      { id: 'logical_reasoning', label: 'Logical Reasoning' },
      { id: 'quant', label: 'Quantitative Techniques' },
    ],
    papers: [
      { id: 'clat_eng', subjectId: 'english', label: 'English Language', shortLabel: 'English', description: 'Passage-based reading and inference.', durationMinutes: 25, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 10 },
      { id: 'clat_gk', subjectId: 'current_affairs', label: 'Current Affairs & GK', shortLabel: 'GK & CA', description: 'National, international, legal & static GK.', durationMinutes: 20, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 10 },
      { id: 'clat_leg', subjectId: 'legal_reasoning', label: 'Legal Reasoning', shortLabel: 'Legal', description: 'Constitutional principles, torts, contracts & criminal law.', durationMinutes: 35, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
      { id: 'clat_log', subjectId: 'logical_reasoning', label: 'Logical Reasoning', shortLabel: 'Logical', description: 'Critical reasoning, assumptions & arguments.', durationMinutes: 25, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 10 },
      { id: 'clat_q', subjectId: 'quant', label: 'Quantitative Techniques', shortLabel: 'Quant', description: 'Ratios, percentages & data interpretation.', durationMinutes: 15, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 10 },
    ],
    combinedMockLabel: 'CLAT UG Full Combined Mock',
    combinedMockDescription: '120 Qs · 120 Marks · 2 Hours structure (+1 / -0.25 marking).',
    flashcardPacks: [
      { id: 'clat_p1', subjectId: 'legal_reasoning', subject: 'Legal Reasoning', topic: 'Legal Maxims, Torts & Constitutional Doctrines', description: 'Essential CLAT legal terms.', color: 'cyan' },
      { id: 'clat_p2', subjectId: 'current_affairs', subject: 'Current Affairs & GK', topic: 'Landmark Judgments & Recent Bills', description: 'High-yield legal GK.', color: 'amber' },
    ],
    pyqPapers: [
      { id: 'clat_pyq_1', name: 'Full UG Paper', subjectId: 'legal_reasoning', paperType: 'Combined Paper' },
      { id: 'clat_pyq_2', name: 'Legal Reasoning & GK', subjectId: 'legal_reasoning', paperType: 'Subject Paper' },
      { id: 'clat_pyq_3', name: 'English & Logical Reasoning', subjectId: 'english', paperType: 'Subject Paper' },
    ],
  },

  cuet: {
    id: 'cuet',
    name: 'CUET',
    shortName: 'CUET',
    category: 'Undergraduate',
    hasVerifiedPattern: true,
    stageLabel: 'CUET UG (NTA)',
    markingNote: '+5 marks per correct answer, -1 mark per incorrect answer.',
    subjects: [
      { id: 'english', label: 'English Language' },
      { id: 'general_test', label: 'General Test' },
      { id: 'domain_subjects', label: 'Domain Subjects' },
    ],
    papers: [
      { id: 'cuet_eng', subjectId: 'english', label: 'English Language', shortLabel: 'English', description: 'Reading comprehension, literary aptitude & vocabulary.', positiveMark: 5, negativeMark: 1, durationMinutes: 60, defaultDrillQuestions: 12 },
      { id: 'cuet_gt', subjectId: 'general_test', label: 'General Test', shortLabel: 'General Test', description: 'GK, Current Affairs, Reasoning & Numerical Ability.', positiveMark: 5, negativeMark: 1, durationMinutes: 60, defaultDrillQuestions: 12 },
      { id: 'cuet_dom', subjectId: 'domain_subjects', label: 'Domain Subject Paper', shortLabel: 'Domain', description: 'NCERT Class 12 domain concepts across Science/Commerce/Arts.', positiveMark: 5, negativeMark: 1, durationMinutes: 60, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'CUET Full Combined Mock',
    combinedMockDescription: 'Language + General Test + Domain practice (+5 / -1 marking).',
    flashcardPacks: [
      { id: 'cuet_p1', subjectId: 'english', subject: 'English Language', topic: 'Vocabulary, Analogies & Figures of Speech', description: 'Fast Section I booster.', color: 'cyan' },
      { id: 'cuet_p2', subjectId: 'general_test', subject: 'General Test', topic: 'Static GK & Mental Ability Tricks', description: 'Core General Test recall.', color: 'emerald' },
    ],
    pyqPapers: [
      { id: 'cuet_pyq_1', name: 'General Test', subjectId: 'general_test', paperType: 'Subject Paper' },
      { id: 'cuet_pyq_2', name: 'Domain Subject Paper', subjectId: 'domain_subjects', paperType: 'Subject Paper' },
      { id: 'cuet_pyq_3', name: 'English Language', subjectId: 'english', paperType: 'Subject Paper' },
    ],
  },

  bitsat: {
    id: 'bitsat',
    name: 'BITSAT',
    shortName: 'BITSAT',
    category: 'Engineering',
    hasVerifiedPattern: true,
    stageLabel: 'Online Computer-Based Test',
    markingNote: '+3 marks per correct answer, -1 mark per incorrect answer.',
    subjects: [
      { id: 'physics', label: 'Physics' },
      { id: 'chemistry', label: 'Chemistry' },
      { id: 'mathematics', label: 'Mathematics' },
      { id: 'english_lr', label: 'English & Logical Reasoning' },
    ],
    papers: [
      { id: 'bits_phy', subjectId: 'physics', label: 'Physics', shortLabel: 'Physics', description: 'Speed-focused mechanics, electromagnetism & optics.', questions: 30, maxMarks: 90, positiveMark: 3, negativeMark: 1, durationMinutes: 45, defaultDrillQuestions: 12 },
      { id: 'bits_chem', subjectId: 'chemistry', label: 'Chemistry', shortLabel: 'Chemistry', description: 'NCERT Organic, Inorganic & Physical.', questions: 30, maxMarks: 90, positiveMark: 3, negativeMark: 1, durationMinutes: 45, defaultDrillQuestions: 12 },
      { id: 'bits_math', subjectId: 'mathematics', label: 'Mathematics', shortLabel: 'Mathematics', description: 'Calculus, Algebra, Vectors & Coordinate Geometry.', questions: 40, maxMarks: 120, positiveMark: 3, negativeMark: 1, durationMinutes: 60, defaultDrillQuestions: 12 },
      { id: 'bits_lr', subjectId: 'english_lr', label: 'English & Logical Reasoning', shortLabel: 'Eng & LR', description: 'Grammar, Vocabulary & Analytical Reasoning.', questions: 30, maxMarks: 90, positiveMark: 3, negativeMark: 1, durationMinutes: 30, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'BITSAT Full Combined Mock',
    combinedMockDescription: '130 Qs · 390 Marks · 3 Hours blueprint (+3 / -1 marking).',
    flashcardPacks: [
      { id: 'bits_p1', subjectId: 'physics', subject: 'Physics', topic: 'Rapid-Fire Formula Recall', description: 'Speed over depth for BITSAT.', color: 'cyan' },
      { id: 'bits_p2', subjectId: 'english_lr', subject: 'English & Logical Reasoning', topic: 'Analogies, Vocabulary & Logic', description: 'Bonus 90-mark booster.', color: 'purple' },
    ],
    pyqPapers: [{ id: 'bits_pyq_1', name: 'Full Test (PCM + English & LR)', subjectId: 'physics', paperType: 'Combined Paper' }],
  },

  rbi_grade_b: {
    id: 'rbi_grade_b',
    name: 'RBI Grade B',
    shortName: 'RBI Grade B',
    category: 'Banking',
    hasVerifiedPattern: true,
    stageLabel: 'Phase I Examination',
    markingNote: '+1 mark per correct answer, -0.25 marks per incorrect answer.',
    subjects: [
      { id: 'general_awareness', label: 'General Awareness' },
      { id: 'english', label: 'English Language' },
      { id: 'quant', label: 'Quantitative Aptitude' },
      { id: 'reasoning', label: 'Reasoning' },
    ],
    papers: [
      { id: 'rbi_ga', subjectId: 'general_awareness', label: 'General Awareness', shortLabel: 'Gen Awareness', description: 'Banking, Economy, Monetary Policy & Current Affairs.', questions: 80, maxMarks: 80, durationMinutes: 25, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
      { id: 'rbi_e', subjectId: 'english', label: 'English Language', shortLabel: 'English', description: 'Comprehension & Verbal Accuracy.', questions: 30, maxMarks: 30, durationMinutes: 25, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 10 },
      { id: 'rbi_q', subjectId: 'quant', label: 'Quantitative Aptitude', shortLabel: 'Quant', description: 'DI, Probability & Arithmetic.', questions: 30, maxMarks: 30, durationMinutes: 25, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 10 },
      { id: 'rbi_r', subjectId: 'reasoning', label: 'Reasoning', shortLabel: 'Reasoning', description: 'Critical Reasoning & Puzzles.', questions: 60, maxMarks: 60, durationMinutes: 45, positiveMark: 1, negativeMark: 0.25, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'RBI Grade B Phase I Combined Mock',
    combinedMockDescription: '200 Qs · 200 Marks · 2 Hours (+1 / -0.25 marking).',
    flashcardPacks: [
      { id: 'rbi_p1', subjectId: 'general_awareness', subject: 'General Awareness', topic: 'RBI Policy Rates, Reports & ESI', description: 'Central banking & economy recall.', color: 'cyan' },
    ],
    pyqPapers: [
      { id: 'rbi_pyq_1', name: 'Phase 1 General Awareness & Quant', subjectId: 'general_awareness', paperType: 'Stage Paper' },
      { id: 'rbi_pyq_2', name: 'Phase 2 ESI & Finance', subjectId: 'general_awareness', paperType: 'Stage Paper' },
    ],
  },

  rrb_ntpc: {
    id: 'rrb_ntpc',
    name: 'RRB NTPC',
    shortName: 'RRB NTPC',
    category: 'Railways',
    hasVerifiedPattern: true,
    stageLabel: 'CBT 1 Stage',
    markingNote: '+1 mark per correct answer, -1/3 mark per incorrect answer.',
    subjects: [
      { id: 'general_awareness', label: 'General Awareness' },
      { id: 'mathematics', label: 'Mathematics' },
      { id: 'reasoning', label: 'General Intelligence & Reasoning' },
    ],
    papers: [
      { id: 'rrb_ga', subjectId: 'general_awareness', label: 'General Awareness', shortLabel: 'Gen Awareness', description: 'History, Polity, Science, Railways & Current Affairs.', questions: 40, maxMarks: 40, durationMinutes: 35, positiveMark: 1, negativeMark: 1 / 3, defaultDrillQuestions: 12 },
      { id: 'rrb_m', subjectId: 'mathematics', label: 'Mathematics', shortLabel: 'Mathematics', description: 'Number System, Decimals, Ratios, Algebra & Geometry.', questions: 30, maxMarks: 30, durationMinutes: 30, positiveMark: 1, negativeMark: 1 / 3, defaultDrillQuestions: 12 },
      { id: 'rrb_r', subjectId: 'reasoning', label: 'General Intelligence & Reasoning', shortLabel: 'Reasoning', description: 'Analogies, Coding, Venn Diagrams & Puzzles.', questions: 30, maxMarks: 30, durationMinutes: 25, positiveMark: 1, negativeMark: 1 / 3, defaultDrillQuestions: 12 },
    ],
    combinedMockLabel: 'RRB NTPC CBT 1 Combined Mock',
    combinedMockDescription: '100 Qs · 100 Marks · 90 Minutes (+1 / -1/3 marking).',
    flashcardPacks: [
      { id: 'rrb_p1', subjectId: 'general_awareness', subject: 'General Awareness', topic: 'Static GK, Science & Railway Zones', description: 'High-frequency NTPC facts.', color: 'emerald' },
    ],
    pyqPapers: [
      { id: 'rrb_pyq_1', name: 'CBT 1 Stage', subjectId: 'general_awareness', paperType: 'Stage Paper' },
      { id: 'rrb_pyq_2', name: 'CBT 2 Stage', subjectId: 'mathematics', paperType: 'Stage Paper' },
    ],
  },

  ugc_net: {
    id: 'ugc_net',
    name: 'UGC NET',
    shortName: 'UGC NET',
    category: 'Teaching & Research',
    hasVerifiedPattern: true,
    stageLabel: 'Paper 1 & Paper 2 (NTA)',
    markingNote: '+2 marks per correct answer. No negative marking.',
    subjects: [
      { id: 'paper_1', label: 'Teaching & Research Aptitude' },
      { id: 'paper_2', label: 'Subject Specific (Paper 2)' },
    ],
    papers: [
      { id: 'net_p1', subjectId: 'paper_1', label: 'Paper 1: Teaching & Research Aptitude', shortLabel: 'Paper 1', description: 'Teaching, Research, ICT, Higher Education, Logic & DI.', questions: 50, maxMarks: 100, durationMinutes: 60, positiveMark: 2, negativeMark: 0, defaultDrillQuestions: 12 },
      { id: 'net_p2', subjectId: 'paper_2', label: 'Paper 2: Subject Specific', shortLabel: 'Paper 2', description: 'Core postgraduate subject mastery.', questions: 100, maxMarks: 200, durationMinutes: 120, positiveMark: 2, negativeMark: 0, defaultDrillQuestions: 15 },
    ],
    combinedMockLabel: 'UGC NET Combined Mock',
    combinedMockDescription: 'Paper 1 + Paper 2 simulation (+2 / 0 negative marking).',
    flashcardPacks: [
      { id: 'net_f1', subjectId: 'paper_1', subject: 'Teaching & Research Aptitude', topic: 'Research Methods, ICT & Indian Logic', description: 'Paper 1 high-yield units.', color: 'cyan' },
    ],
    pyqPapers: [
      { id: 'net_pyq_1', name: 'Paper 1: Teaching & Research Aptitude', subjectId: 'paper_1', paperType: 'Stage Paper' },
      { id: 'net_pyq_2', name: 'Paper 2: Subject Specific', subjectId: 'paper_2', paperType: 'Subject Paper' },
    ],
  },
};

function buildFallbackExamConfig(rawName: string): ExamConfig {
  const name = resolveCanonicalExamName(rawName);
  const id = normalizeKey(name) || 'custom_exam';
  const paperNames = EXAM_PAPERS[name] || [`${name} Core Syllabus`, `${name} Aptitude & Practice`];
  const papers: ExamPaperConfig[] = paperNames.map((p, idx) => {
    const cleanSubject = p.replace(/^Paper\s*\d+\s*:\s*/i, '').trim() || `Paper ${idx + 1}`;
    const subjectId = normalizeKey(cleanSubject) || `paper_${idx + 1}`;
    return {
      id: `${id}_${subjectId}`,
      subjectId,
      label: p,
      shortLabel: cleanSubject.slice(0, 22),
      description: `Focused practice questions scoped strictly to ${name} — ${p}.`,
      defaultDrillQuestions: 12,
    };
  });

  const subjects = papers.map((p) => ({
    id: p.subjectId,
    label: p.shortLabel,
  }));

  return {
    id,
    name,
    shortName: name,
    category: 'Competitive',
    hasVerifiedPattern: false,
    stageLabel: 'Standard Practice Pattern',
    subjects,
    papers,
    combinedMockLabel: `${name} Full Combined Mock`,
    combinedMockDescription: `Cross-subject practice mock scoped strictly to ${name}. Official question/mark blueprints vary by notification.`,
    flashcardPacks: subjects.slice(0, 4).map((s, idx) => ({
      id: `${id}_fc_${s.id}`,
      subjectId: s.id,
      subject: s.label,
      topic: `${name} Core ${s.label} Concepts`,
      description: `Active recall deck focused exclusively on ${name}.`,
      color: ['cyan', 'emerald', 'blue', 'amber'][idx % 4],
    })),
    pyqPapers: paperNames.map((p, idx) => ({
      id: `${id}_pyq_${idx + 1}`,
      name: p,
      subjectId: papers[idx]?.subjectId || 'general',
      paperType: 'Subject Paper' as const,
    })),
  };
}

export function getExamConfig(rawExam?: string | null): ExamConfig {
  const id = normalizeExamId(rawExam);
  return VERIFIED_EXAMS[id] || buildFallbackExamConfig(rawExam || 'JEE Main');
}

export function getPapersForAcademy(config: ExamConfig, academy?: string | null): ExamPaperConfig[] {
  if (!config.academies || config.academies.length === 0) return config.papers;
  const activeAcademy = academy && config.academies.some((a) => a.id === academy)
    ? academy
    : config.academies[0].id;
  return config.papers.filter((p) => !p.academies || p.academies.includes(activeAcademy));
}

export function getSubjectsForAcademy(config: ExamConfig, academy?: string | null) {
  if (!config.academies || config.academies.length === 0) return config.subjects;
  const activeAcademy = academy && config.academies.some((a) => a.id === academy)
    ? academy
    : config.academies[0].id;
  return config.subjects.filter((s) => !s.academies || s.academies.includes(activeAcademy));
}

export function getFlashcardPacksForAcademy(config: ExamConfig, academy?: string | null): FlashcardPackConfig[] {
  if (!config.academies || config.academies.length === 0) return config.flashcardPacks;
  const activeAcademy = academy && config.academies.some((a) => a.id === academy)
    ? academy
    : config.academies[0].id;
  return config.flashcardPacks.filter((p) => !p.academies || p.academies.includes(activeAcademy));
}

export function getPYQPapersForAcademy(config: ExamConfig, academy?: string | null): ExamPYQPaperConfig[] {
  if (!config.academies || config.academies.length === 0) return config.pyqPapers;
  const activeAcademy = academy && config.academies.some((a) => a.id === academy)
    ? academy
    : config.academies[0].id;
  return config.pyqPapers.filter((p) => !p.academies || p.academies.includes(activeAcademy));
}

export function getDefaultAcademy(rawExam?: string | null): string | undefined {
  const cfg = getExamConfig(rawExam);
  return cfg.academies && cfg.academies.length > 0 ? cfg.academies[0].id : undefined;
}
