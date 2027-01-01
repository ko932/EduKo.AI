import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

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
  currentPeriodEnd: string | null; // null = permanent free Access plan
  cancelAtPeriodEnd: boolean;
  providerOrderId?: string;
  providerPaymentId?: string;
  lastPaymentStatus?: 'succeeded' | 'failed' | 'pending';
  lastPaymentError?: string;
  promoCodeUsed?: string;
  updatedAt: string;
  createdAt: string;
}

export interface UsageCounterRecord {
  userId: string;
  periodKey: string; // YYYY-MM
  counts: Partial<Record<FeatureKey, number>>;
  updatedAt: string;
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

export interface StoredDocMeta {
  docId: string;
  kind: 'student_id' | 'fee_receipt';
  mimeType: string;
  sizeBytes: number;
  sha256: string;
  originalExt: string;
  storedFile: string; // UUID filename inside private vault ONLY
  uploadedAt: string;
  deletedAt?: string;
}

export interface CampusPassApplication {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  collegeName: string;
  status: CampusPassStatus;
  studentIdDoc: StoredDocMeta | null;
  feeReceiptDoc: StoredDocMeta | null;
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

export interface SubscriptionStoreData {
  plans: Record<SubscriptionTierId, PlanDefinition>;
  subscriptions: Record<string, UserSubscriptionRecord>;
  usage: Record<string, UsageCounterRecord>; // key: `${userId}::${YYYY-MM}`
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
  campusApplications: Record<string, CampusPassApplication>; // key: userId
  campaigns: PromoCampaign[];
  auditLogs: AuditLogEntry[];
  webhookEvents: string[];
  invoiceSeq: number;
}

const VAULT_ROOT = path.resolve(process.cwd(), '.private_vault');
const DOCS_DIR = path.resolve(VAULT_ROOT, 'campus_docs');
const STORE_PATH = path.resolve(VAULT_ROOT, 'store.json');

export const FEATURE_LABELS: Record<FeatureKey, { label: string; unit: string }> = {
  ko_ai_messages: { label: 'Ko AI Messages', unit: '/mo' },
  live_tutor_minutes: { label: 'Live Tutor Minutes', unit: ' min/mo' },
  subject_faculty_sessions: { label: 'Subject Faculty Sessions', unit: '/mo' },
  mock_exams: { label: 'Mock Examinations', unit: '/mo' },
  ai_notes: { label: 'AI-Generated Notes', unit: '/mo' },
  flashcard_generations: { label: 'Flashcard Generations', unit: '/mo' },
  video_analysis: { label: 'AI Video Analysis', unit: '/mo' },
  image_generation: { label: 'AI Image Studio', unit: '/mo' },
  project_evaluation: { label: 'Project Evaluations', unit: '/mo' },
};

export const CAMPUS_PASS_PRICE_INR = 2899;
export const SCHOLAR_ANNUAL_PRICE_INR = 3499;
export const SCHOLAR_MONTHLY_EQUIVALENT_INR = 499 * 12; // ₹5,988

export const DEFAULT_PLANS: Record<SubscriptionTierId, PlanDefinition> = {
  access: {
    id: 'access',
    name: 'Eduko Access',
    tagline: 'Free forever starting point for every learner.',
    monthlyPriceInr: 0,
    yearlyPriceInr: 0,
    features: [
      'Free forever account',
      'Essential Ko AI doubt solving',
      'Core Smart Notes & Flashcards',
      'Past Papers (6-year archive)',
      'Study Planner & Form Central',
    ],
    limits: {
      ko_ai_messages: 30,
      live_tutor_minutes: 10,
      subject_faculty_sessions: 10,
      mock_exams: 2,
      ai_notes: 5,
      flashcard_generations: 5,
      video_analysis: 1,
      image_generation: 2,
      project_evaluation: 1,
    },
    active: true,
  },
  focus: {
    id: 'focus',
    name: 'Eduko Focus',
    tagline: 'Your everyday learning companion.',
    monthlyPriceInr: 99,
    yearlyPriceInr: 1188,
    features: [
      'Everything in Eduko Access',
      'Enhanced Ko AI learning assistance',
      'More Smart Notes & Flashcard decks',
      'Additional Mock Exam attempts',
      'Improved daily study resources',
    ],
    limits: {
      ko_ai_messages: 150,
      live_tutor_minutes: 40,
      subject_faculty_sessions: 60,
      mock_exams: 10,
      ai_notes: 25,
      flashcard_generations: 25,
      video_analysis: 5,
      image_generation: 8,
      project_evaluation: 5,
    },
    active: true,
  },
  focus_plus: {
    id: 'focus_plus',
    name: 'Eduko Focus Plus',
    tagline: 'Build a stronger, smarter study routine.',
    monthlyPriceInr: 249,
    yearlyPriceInr: 2988,
    popular: true,
    features: [
      'Everything in Eduko Focus',
      'Expanded Ko AI & Subject Faculty access',
      'Deeper revision notes & flashcards',
      'More full-length Mock Examinations',
      'Progress insights & productivity tools',
      'AI Project Builder blueprints',
    ],
    limits: {
      ko_ai_messages: 450,
      live_tutor_minutes: 120,
      subject_faculty_sessions: 180,
      mock_exams: 30,
      ai_notes: 75,
      flashcard_generations: 75,
      video_analysis: 20,
      image_generation: 25,
      project_evaluation: 20,
    },
    active: true,
  },
  scholar: {
    id: 'scholar',
    name: 'Eduko Scholar',
    tagline: 'Your complete AI-powered learning ecosystem.',
    monthlyPriceInr: 499,
    yearlyPriceInr: SCHOLAR_ANNUAL_PRICE_INR,
    campusPassYearlyPriceInr: CAMPUS_PASS_PRICE_INR,
    features: [
      'Everything in Eduko Focus Plus',
      'Premium Ko AI & Live 3D Tutor access',
      'Advanced Subject Faculty mentoring',
      'Enhanced Mock Exams & analytics',
      'AI Video Studio & Video Analysis',
      'Image Studio & full project builder',
    ],
    limits: {
      ko_ai_messages: 2000,
      live_tutor_minutes: 450,
      subject_faculty_sessions: 600,
      mock_exams: 100,
      ai_notes: 250,
      flashcard_generations: 250,
      video_analysis: 80,
      image_generation: 100,
      project_evaluation: 80,
    },
    active: true,
  },
};

function ensureVaultDirs() {
  fs.mkdirSync(DOCS_DIR, { recursive: true });
}

function createInitialStore(): SubscriptionStoreData {
  return {
    plans: JSON.parse(JSON.stringify(DEFAULT_PLANS)),
    subscriptions: {},
    usage: {},
    payments: [],
    invoices: [],
    campusApplications: {},
    campaigns: [],
    auditLogs: [],
    webhookEvents: [],
    invoiceSeq: 1001,
  };
}

let cachedStore: SubscriptionStoreData | null = null;

export function loadStore(): SubscriptionStoreData {
  if (cachedStore) return cachedStore;
  ensureVaultDirs();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SubscriptionStoreData>;
      // Preserve existing user history while guaranteeing all 6-plan canonical prices exist
      cachedStore = {
        plans: {
          access: {
            ...DEFAULT_PLANS.access,
            ...(parsed.plans?.access || {}),
            monthlyPriceInr: 0,
            yearlyPriceInr: 0,
          },
          focus: {
            ...DEFAULT_PLANS.focus,
            ...(parsed.plans?.focus || {}),
            monthlyPriceInr: DEFAULT_PLANS.focus.monthlyPriceInr,
            yearlyPriceInr: DEFAULT_PLANS.focus.yearlyPriceInr,
          },
          focus_plus: {
            ...DEFAULT_PLANS.focus_plus,
            ...(parsed.plans?.focus_plus || {}),
            monthlyPriceInr: DEFAULT_PLANS.focus_plus.monthlyPriceInr,
            yearlyPriceInr: DEFAULT_PLANS.focus_plus.yearlyPriceInr,
          },
          scholar: {
            ...DEFAULT_PLANS.scholar,
            ...(parsed.plans?.scholar || {}),
            monthlyPriceInr: DEFAULT_PLANS.scholar.monthlyPriceInr,
            yearlyPriceInr: SCHOLAR_ANNUAL_PRICE_INR,
            campusPassYearlyPriceInr: CAMPUS_PASS_PRICE_INR,
          },
        },
        subscriptions: parsed.subscriptions || {},
        usage: parsed.usage || {},
        payments: Array.isArray(parsed.payments) ? parsed.payments : [],
        invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
        campusApplications: parsed.campusApplications || {},
        campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
        webhookEvents: Array.isArray(parsed.webhookEvents) ? parsed.webhookEvents : [],
        invoiceSeq: typeof parsed.invoiceSeq === 'number' ? parsed.invoiceSeq : 1001,
      };
      return cachedStore;
    } catch (err) {
      console.error('Failed to read subscription store, initializing fresh store:', err);
    }
  }
  cachedStore = createInitialStore();
  saveStore(cachedStore);
  return cachedStore;
}

export function saveStore(store: SubscriptionStoreData): void {
  ensureVaultDirs();
  cachedStore = store;
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, STORE_PATH);
}

export function appendAuditLog(
  store: SubscriptionStoreData,
  entry: Omit<AuditLogEntry, 'id' | 'createdAt'>
): AuditLogEntry {
  const full: AuditLogEntry = {
    ...entry,
    id: `aud_${crypto.randomUUID()}`,
    createdAt: new Date().toISOString(),
  };
  store.auditLogs.unshift(full);
  if (store.auditLogs.length > 500) {
    store.auditLogs = store.auditLogs.slice(0, 500);
  }
  return full;
}

export function currentPeriodKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function resolveEffectiveSubscription(
  store: SubscriptionStoreData,
  userId: string,
  email = ''
): UserSubscriptionRecord {
  const existing = store.subscriptions[userId];
  const nowIso = new Date().toISOString();

  if (!existing) {
    return {
      userId,
      email,
      planId: 'access',
      billingCycle: 'monthly',
      isCampusPass: false,
      status: 'active',
      amountPaidInr: 0,
      currency: 'INR',
      currentPeriodStart: nowIso,
      currentPeriodEnd: null,
      cancelAtPeriodEnd: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  // Enforce automatic expiry downgrade to Access when paid period has passed
  if (
    existing.planId !== 'access' &&
    existing.currentPeriodEnd &&
    new Date(existing.currentPeriodEnd).getTime() <= Date.now()
  ) {
    existing.status = 'expired';
    existing.updatedAt = nowIso;
    saveStore(store);
    return {
      ...existing,
      planId: 'access',
      status: 'expired',
    };
  }

  // Also check campus pass status expiration independently
  const app = store.campusApplications[userId];
  if (app && app.status === 'approved' && app.expiresAt && new Date(app.expiresAt).getTime() <= Date.now()) {
    app.status = 'expired';
    app.updatedAt = nowIso;
    appendAuditLog(store, {
      actorUid: 'system',
      actorEmail: 'system@eduko.ai',
      actorRole: 'system',
      action: 'campus_pass_expired',
      targetType: 'campus_pass',
      targetId: app.id,
      details: `Campus Pass approval expired for ${app.email}.`,
    });
    saveStore(store);
  }

  return existing;
}

export function getEffectivePlanId(sub: UserSubscriptionRecord): SubscriptionTierId {
  if (sub.status === 'active' || sub.status === 'trialing') {
    return sub.planId;
  }
  return 'access';
}

export function getUserUsage(store: SubscriptionStoreData, userId: string): UsageCounterRecord {
  const periodKey = currentPeriodKey();
  const key = `${userId}::${periodKey}`;
  if (!store.usage[key]) {
    store.usage[key] = {
      userId,
      periodKey,
      counts: {},
      updatedAt: new Date().toISOString(),
    };
  }
  return store.usage[key];
}

export function consumeEntitlement(
  userId: string,
  email: string,
  feature: FeatureKey,
  units = 1
): {
  allowed: boolean;
  planId: SubscriptionTierId;
  planName: string;
  used: number;
  limit: number;
  remaining: number;
  periodKey: string;
} {
  const store = loadStore();
  const sub = resolveEffectiveSubscription(store, userId, email);
  const effectivePlanId = getEffectivePlanId(sub);
  const plan = store.plans[effectivePlanId] || DEFAULT_PLANS.access;
  const limit = Math.max(0, Number(plan.limits[feature] ?? 0));
  const usage = getUserUsage(store, userId);
  const used = Number(usage.counts[feature] || 0);

  if (used + units > limit) {
    return {
      allowed: false,
      planId: effectivePlanId,
      planName: plan.name,
      used,
      limit,
      remaining: Math.max(0, limit - used),
      periodKey: usage.periodKey,
    };
  }

  usage.counts[feature] = used + units;
  usage.updatedAt = new Date().toISOString();
  saveStore(store);

  return {
    allowed: true,
    planId: effectivePlanId,
    planName: plan.name,
    used: used + units,
    limit,
    remaining: Math.max(0, limit - (used + units)),
    periodKey: usage.periodKey,
  };
}

export function detectFileSignature(buf: Buffer): { mimeType: string; ext: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mimeType: 'image/jpeg', ext: 'jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mimeType: 'image/png', ext: 'png' };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mimeType: 'image/webp', ext: 'webp' };
  }
  // PDF: %PDF-
  if (buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return { mimeType: 'application/pdf', ext: 'pdf' };
  }
  return null;
}

export const MAX_VERIFICATION_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export function writePrivateDocument(
  base64Data: string,
  kind: 'student_id' | 'fee_receipt'
): StoredDocMeta {
  ensureVaultDirs();
  const cleaned = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
  const buf = Buffer.from(cleaned.trim(), 'base64');
  if (buf.length === 0) {
    throw new Error('Uploaded file is empty.');
  }
  if (buf.length > MAX_VERIFICATION_FILE_BYTES) {
    throw new Error('File exceeds the 5 MB maximum upload limit.');
  }

  const detected = detectFileSignature(buf);
  if (!detected) {
    throw new Error('Unsupported file format. Please upload a valid JPG, PNG, WebP, or PDF document.');
  }

  const docId = `doc_${crypto.randomUUID()}`;
  const storedFile = `${docId}.bin`;
  const targetPath = path.resolve(DOCS_DIR, storedFile);
  if (!targetPath.startsWith(DOCS_DIR + path.sep)) {
    throw new Error('Invalid storage path rejected.');
  }

  fs.writeFileSync(targetPath, buf, { mode: 0o600 });
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');

  return {
    docId,
    kind,
    mimeType: detected.mimeType,
    sizeBytes: buf.length,
    sha256,
    originalExt: detected.ext,
    storedFile,
    uploadedAt: new Date().toISOString(),
  };
}

export function readPrivateDocument(meta: StoredDocMeta): Buffer | null {
  if (!meta || meta.deletedAt || !meta.storedFile) return null;
  if (!/^doc_[a-f0-9-]+\.bin$/i.test(meta.storedFile)) return null;
  const targetPath = path.resolve(DOCS_DIR, meta.storedFile);
  if (!targetPath.startsWith(DOCS_DIR + path.sep)) return null;
  if (!fs.existsSync(targetPath)) return null;
  return fs.readFileSync(targetPath);
}

export function deletePrivateDocumentFile(meta: StoredDocMeta | null): boolean {
  if (!meta || meta.deletedAt || !meta.storedFile) return false;
  if (!/^doc_[a-f0-9-]+\.bin$/i.test(meta.storedFile)) return false;
  const targetPath = path.resolve(DOCS_DIR, meta.storedFile);
  if (!targetPath.startsWith(DOCS_DIR + path.sep)) return false;
  try {
    if (fs.existsSync(targetPath)) {
      fs.unlinkSync(targetPath);
    }
    meta.deletedAt = new Date().toISOString();
    return true;
  } catch {
    return false;
  }
}

export function sanitizeApplicationForUser(app: CampusPassApplication) {
  return {
    id: app.id,
    userId: app.userId,
    fullName: app.fullName,
    email: app.email,
    collegeName: app.collegeName,
    status: app.status,
    studentIdDoc: app.studentIdDoc
      ? {
          docId: app.studentIdDoc.docId,
          mimeType: app.studentIdDoc.mimeType,
          sizeBytes: app.studentIdDoc.sizeBytes,
          uploadedAt: app.studentIdDoc.uploadedAt,
          deletedAt: app.studentIdDoc.deletedAt,
        }
      : null,
    feeReceiptDoc: app.feeReceiptDoc
      ? {
          docId: app.feeReceiptDoc.docId,
          mimeType: app.feeReceiptDoc.mimeType,
          sizeBytes: app.feeReceiptDoc.sizeBytes,
          uploadedAt: app.feeReceiptDoc.uploadedAt,
          deletedAt: app.feeReceiptDoc.deletedAt,
        }
      : null,
    duplicateFlags: app.duplicateFlags,
    reviewerNote: app.reviewerNote,
    reviewedAt: app.reviewedAt,
    expiresAt: app.expiresAt,
    purgeAfter: app.purgeAfter,
    documentsPurgedAt: app.documentsPurgedAt,
    submittedAt: app.submittedAt,
    updatedAt: app.updatedAt,
  };
}
