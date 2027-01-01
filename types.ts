
export enum AppView {
  HOME = 'home',
  KO_AI = 'ko_ai',
  TOOLS = 'tools',
  CAREER = 'career',
  PRICING = 'pricing',
  STORE = 'store',
  EXAMS = 'exams',
  LIVE_TUTOR = 'live_tutor',
  STUDY_BATTLE = 'study_battle',
  MOCK_EXAMS = 'mock_exams',
  LEADERBOARD = 'leaderboard',
  FLASHCARDS = 'flashcards',
  TIMETABLE = 'timetable',
  PROGRAM_EVALUATOR = 'program_evaluator',
  AI_TUTOR = 'ai_tutor',
  FORM_CENTRAL = 'form_central',
  SMART_NOTES = 'smart_notes',
  FAQ = 'faq',
  LOGIN = 'login',
  ACCOUNT = 'account',
  VIDEO_LECTURE = 'video_lecture',
  FEEDBACK = 'feedback',
  COUNSELLING = 'counselling',
  AI_PROJECT_BUILDER = 'ai_project_builder',
  PYQ_ARCHIVE = 'pyq_archive',
  EXAM_COUNTDOWN = 'exam_countdown',
  VIDEO_ANALYSIS = 'video_analysis',
  IMAGE_STUDIO = 'image_studio',
  CAMPUS_PASS = 'campus_pass',
  BILLING_CENTRE = 'billing_centre',
  ONBOARDING = 'onboarding',
  FOUNDER_CONSOLE = 'founder_console'
}

export type ChatMode = 'chat' | 'analysis' | 'writing' | 'research';

export interface SavedMoment {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  tutorId?: string;
  createdAt?: unknown;
}

export interface UserPreference {
  ownerId: string;
  speechRate: number;
  personalityId: 'Friendly' | 'Strict' | 'Wise' | 'Energetic' | 'Funny';
  environment: InterfaceTheme;
  style: 'anime' | 'game' | 'realistic';
  cameraAngle: 'close' | 'mid' | 'wide';
  createdAt?: unknown;
}

export interface CustomExamTimer {
  id: string;
  name: string;
  date: string;
  imageUrl?: string;
  isPinned: boolean;
}

export type AppTheme = 'obsidian' | 'dark' | 'light';

export type InterfaceTheme = 
  | 'plain-dark'
  | 'minimal-focus' 
  | 'winter-snow'
  | 'dark-scholar' 
  | 'cosmic-focus' 
  | 'motivator-mode' 
  | 'soft-pookie' 
  | 'lovey-dovey' 
  | 'silent-monk' 
  | 'neon-gamer' 
  | 'light-academia' 
  | 'midnight-rain'
  | 'black-cosmos';

export type AvatarLook = 'executive' | 'professor' | 'casual' | 'blue-halter' | 'yellow-sundress';

export interface AvatarConfig {
  style: 'anime' | 'game' | 'realistic';
  look?: AvatarLook;
  voiceTone: number; 
  speed: number;
  emotionLevel: number;
  cameraAngle: 'close' | 'mid' | 'wide';
  environment: InterfaceTheme;
  personality: 'Friendly' | 'Strict' | 'Wise' | 'Energetic' | 'Funny';
  accent?: 'us-natural' | 'uk-crisp' | 'in-direct' | 'gu-gujarati' | 'hi-hindi' | 'mr-marathi' | 'au-friendly' | 'us-sweet' | 'uk-gentle' | 'jp-cute' | 'fr-melodic' | 'in-warm' | 'us' | 'uk' | 'in' | 'au' | string;
  customInstructions?: string;
  morphTargets?: Record<string, number>;
  baseImage?: string; 
  sharedFileContext?: string; 
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  grade: string;
  targetExam: string;
  selectedAcademy?: string;
  points: number;
  joinedDate: string;
  provider?: 'google' | 'email';
  avatarConfig?: AvatarConfig;
  schoolName?: string;
  collegeName?: string;
  recentMarks?: string;
  city?: string;
  state?: string;
  mockTestsCount?: number;
  toppedCount?: number;
  badges?: string[];
  // Student Onboarding & Personalized Profile fields
  phoneNumber?: string;
  bio?: string;
  educationLevel?: 'school' | 'college' | 'competitive' | 'professional';
  institution?: string;
  university?: string;
  board?: string;
  classLevel?: string;
  course?: string;
  branch?: string;
  stream?: string;
  semester?: string;
  academicYear?: string;
  studyStatus?: string;
  attemptYear?: string;
  prepStage?: string;
  targetExams?: string[];
  learningGoals?: string[];
  primaryGoal?: string;
  preferredSubjects?: string[];
  weakSubjects?: string[];
  improveTopics?: string[];
  learningStyle?: string[];
  preferredLanguage?: string;
  dailyStudyTarget?: string;
  studySchedule?: string;
  difficultyLevel?: string;
  explanationStyle?: string;
  onboardingCompleted?: boolean;
  emailVerified?: boolean;
  updatedAt?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: number;
  sender?: string;
  attachment?: { name: string; type: string; url: string };
  sources?: any[];
}

export interface ChatSession {
  id: string;
  type: 'ko' | 'tutor' | 'form';
  title: string;
  messages: ChatMessage[];
  lastTimestamp: number;
  tutorId?: string;
  mode?: ChatMode;
}

export interface ToolItem {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  tutorId?: string;
}

export interface TutorConfig {
  id: string;
  name: string;
  subject: string;
  personality: string;
  color: string;
  icon: string;
  specialty: string[];
  gender?: 'female' | 'male';
  avatarUrl?: string;
}

export interface ExamFormInfo {
  id: string;
  name: string;
  officialLink: string;
  status: 'Open' | 'Upcoming' | 'Closed';
  deadline: string;
  category: string;
  description: string;
  keyDocuments: string[];
}
// Remaining interfaces unchanged...
export interface ExamDetail {
  id: string;
  name: string;
  category: string;
  type: string;
  subCategory: string;
  region: string;
  difficulty: string;
  description: string;
  pattern: string;
  subjects: string[];
  officialLink: string;
  formId?: string;
  salaryScope?: string;
  eligibility: string;
  bestTutorId?: string;
  roiScope?: string;
}

export interface SampleVideo {
  id: string;
  title: string;
  subject: string;
  description: string;
  duration: string;
  quality: string;
  complexity: number;
  videoUrl: string;
}

export interface MockQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  subject: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  examContext: string;
}

export interface TimetableResponse {
  schedule: {
    time: string;
    activity: string;
    subject?: string;
    isBreak: boolean;
  }[];
  strategyAdvice: string;
}

export interface ProgramAnalysis {
  recommendedStream: string;
  roadmap: string[];
  degreeProfile: {
    title: string;
    description: string;
    pros: string[];
    cons: string[];
    avgPackage: string;
    scope: string;
  };
  verdict: string;
}

export interface NoteContent {
  topic: string;
  subject: string;
  executiveSummary: string;
  conceptBreakdown: {
    title: string;
    description: string;
    keyMechanisms: string[];
  }[];
  examStrategicAnalysis: {
    strategy: string;
    commonMistakes: string[];
    highYieldFocusAreas: string[];
  };
  mustRemember: {
    term: string;
    logic: string;
  }[];
  mindMap: {
    core: string;
    branches: string[];
  };
  practiceDrills: string[];
  motivationalQuotes?: string[];
}

export interface CareerAnalysis {
  suggestedColleges: {
    name: string;
    location: string;
    estimatedFees: string;
    pros: string[];
    cons: string[];
    admissionProcess: string;
    placementHighlights: string;
    rating: number;
  }[];
  marketOutlook: string;
  strategicAdvice: string;
}

export interface StudyGroup {
  id: string;
  name: string;
  examGoal: string;
  members: number;
  description: string;
  lastActive: string;
}

export interface ExamResult {
  score: number;
  total: number;
  breakdown: Record<string, number>;
  questions: MockQuestion[];
  userAnswers: number[];
}

export enum BattleMode {
  WHITEBOARD = 'whiteboard',
  CLASSROOM = 'classroom'
}

export interface ProjectBlueprint {
  title: string;
  summary: string;
  techStack: { name: string; reason: string }[];
  phases: {
    id: number;
    title: string;
    content: string;
    steps?: {
      title: string;
      action: string;
      why: string;
      test: string;
    }[];
  }[];
  resources: {
    name: string;
    type: 'Hardware' | 'Software' | 'Documentation';
    source: string;
  }[];
  lecture?: {
    title: string;
    videoUrl: string;
    chapters: string[];
  };
  finalization: {
    readme: string;
    reportFormat: string;
    pptTips: string;
  };
  scaling: string[];
  skillsLearned: string[];
  socialPost: string;
}

export interface SuggestedProject {
  title: string;
  type: string;
  difficulty: string;
  time: string;
  value: string;
  description: string;
}

export interface PYQAnalysisData {
  topicWeightage: {
    topic: string;
    count: number;
    percentage: number;
    trend: 'increasing' | 'stable' | 'declining';
  }[];
  difficultyDistribution: {
    easy: number;
    moderate: number;
    hard: number;
  };
  patterns: string[];
  emergingTopics: string[];
  strategy: string;
}

export type StudyLogSource = 'focus' | 'mock' | 'flashcards' | 'live' | 'manual';

export interface StudyLog {
  id: string;
  ownerId: string;
  minutes: number;
  subject: string;
  source: StudyLogSource;
  dateKey: string; // YYYY-MM-DD local date
  createdAt?: unknown;
}

export interface SubjectScore {
  correct: number;
  total: number;
}

export type MockPaperType = 'subject' | 'combined';

export interface MockAttempt {
  id: string;
  ownerId: string;
  examType: string;
  examId?: string;
  subjectId?: string;
  subjectLabel?: string;
  paperType?: MockPaperType;
  academy?: string;
  marks?: number;
  maxMarks?: number;
  accuracy?: number;
  score: number;
  total: number;
  subjectScores: Record<string, SubjectScore>;
  weakTopics: string[];
  createdAt?: unknown;
}

export interface LeaderboardEntry {
  id: string;
  ownerId: string;
  displayName: string;
  avatar?: string;
  examId: string;
  examName: string;
  subjectId?: string;
  subjectLabel?: string;
  academy?: string;
  paperType: MockPaperType;
  attemptId: string;
  score: number;
  total: number;
  marks: number;
  maxMarks: number;
  accuracy: number;
  isPublic: boolean;
  createdAt?: unknown;
}

export type StudyRating = 'again' | 'hard' | 'good' | 'easy';

export interface FlashcardItem {
  id: string;
  ownerId: string;
  deck: string;
  subject: string;
  examId?: string;
  topic?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  bookmarked?: boolean;
  front: string;
  back: string;
  examContext?: string;
  interval: number; // days
  easeFactor: number; // SM-2 EF (1.3 - 3.5)
  repetitions: number;
  dueAtMs: number;
  lastReviewedAtMs?: number;
  createdAt?: unknown;
}

export interface DailyMission {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  minutes: number;
  completed: boolean;
  createdAt?: unknown;
}

export type UserRole = 'student' | 'teacher' | 'moderator' | 'admin' | 'founder';
export type SubscriptionTierId = 'access' | 'focus' | 'focus_plus' | 'scholar';
export type BillingCycle = 'monthly' | 'yearly';
export type SubscriptionStatus =
  | 'free'
  | 'pending_activation'
  | 'active'
  | 'trialing'
  | 'payment_failed'
  | 'past_due'
  | 'grace_period'
  | 'cancelled'
  | 'expired'
  | 'suspended'
  | 'pending_payment';

export type CampusPassStatus =
  | 'not_submitted'
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'additional_info_required'
  | 'expired';

export type FeatureKey =
  | 'ko_ai_messages'
  | 'live_tutor_minutes'
  | 'subject_faculty_sessions'
  | 'mock_exams'
  | 'ai_notes'
  | 'flashcard_generations'
  | 'video_analysis'
  | 'image_generation'
  | 'project_evaluation';

export type FeatureLimits = Record<FeatureKey, number>;

export interface PlanDefinition {
  id: SubscriptionTierId;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  campusPassYearlyPriceInr?: number;
  popular?: boolean;
  features: string[];
  limits: FeatureLimits;
  active: boolean;
}

export interface UserSubscriptionRecord {
  userId: string;
  email: string;
  planId: SubscriptionTierId;
  billingCycle: BillingCycle;
  isCampusPass: boolean;
  status: SubscriptionStatus;
  amountPaidInr: number;
  currency: 'INR';
  currentPeriodStart: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  providerOrderId?: string;
  providerPaymentId?: string;
  lastPaymentStatus?: 'succeeded' | 'failed' | 'pending';
  lastPaymentError?: string;
  promoCodeUsed?: string;
  updatedAt: string;
  createdAt: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  email: string;
  planId: SubscriptionTierId;
  billingCycle: BillingCycle;
  isCampusPass: boolean;
  amountInr: number;
  discountInr: number;
  promoCode?: string;
  currency: 'INR';
  status:
    | 'pending'
    | 'processing'
    | 'created'
    | 'succeeded'
    | 'failed'
    | 'refunded'
    | 'cancelled'
    | 'expired';
  paymentMethod?: string;
  provider: 'razorpay' | 'stripe';
  providerOrderId: string;
  providerPaymentId?: string;
  failureReason?: string;
  invoiceNumber?: string;
  verifiedByWebhook: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InvoiceRecord {
  invoiceNumber: string;
  paymentId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  planName: string;
  billingCycle: BillingCycle;
  isCampusPass: boolean;
  subtotalInr: number;
  discountInr: number;
  taxInr: number;
  totalInr: number;
  currency: 'INR';
  issuedAt: string;
  periodStart: string;
  periodEnd: string;
}

export interface CampusPassDocSummary {
  docId: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
  deletedAt?: string;
}

export interface CampusPassApplicationView {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  collegeName: string;
  status: CampusPassStatus;
  studentIdDoc: CampusPassDocSummary | null;
  feeReceiptDoc: CampusPassDocSummary | null;
  duplicateFlags: string[];
  reviewerNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  expiresAt?: string;
  purgeAfter?: string;
  documentsPurgedAt?: string;
  submittedAt: string;
  updatedAt: string;
}

export interface PromoCampaign {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  applicablePlans: SubscriptionTierId[];
  maxRedemptions: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: 'user' | 'admin' | 'webhook' | 'system';
  action: string;
  targetType: 'subscription' | 'payment' | 'campus_pass' | 'document' | 'plan' | 'campaign';
  targetId: string;
  details: string;
  createdAt: string;
}


