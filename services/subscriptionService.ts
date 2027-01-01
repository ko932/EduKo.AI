import { auth } from '../firebase';
import {
  AuditLogEntry,
  BillingCycle,
  CampusPassApplicationView,
  CampusPassStatus,
  FeatureKey,
  FeatureLimits,
  InvoiceRecord,
  PaymentRecord,
  PlanDefinition,
  PromoCampaign,
  SubscriptionStatus,
  SubscriptionTierId,
  UserSubscriptionRecord,
} from '../types';

async function authHeaders(includeJson = true): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  if (includeJson) headers['Content-Type'] = 'application/json';
  try {
    if (typeof auth.authStateReady === 'function') {
      await auth.authStateReady();
    }
    const token = await auth.currentUser?.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch (err) {
    console.warn('Could not read Firebase ID token:', err);
  }
  return headers;
}

async function apiRequest<T>(
  url: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const baseHeaders = requireAuth
    ? await authHeaders(Boolean(options.body))
    : options.body
    ? { 'Content-Type': 'application/json' }
    : {};

  const res = await fetch(url, {
    ...options,
    headers: {
      ...baseHeaders,
      ...(options.headers as Record<string, string> | undefined),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error || `Request failed (${res.status})`) as Error & {
      status?: number;
      code?: string;
    };
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  return data as T;
}

export interface FeatureLabelMeta {
  label: string;
  unit: string;
}

export interface PlansCatalogResponse {
  plans: PlanDefinition[];
  featureLabels: Record<FeatureKey, FeatureLabelMeta>;
  campusPass: {
    priceInr: number;
    scholarAnnualPriceInr: number;
    savingsInr: number;
    monthlyEquivalentInr: number;
    discountPercent: number;
  };
  gateway: {
    provider: string;
    stripeConfigured?: boolean;
    checkoutConfigured: boolean;
    webhookConfigured: boolean;
  };
}

export interface MySubscriptionResponse {
  subscription: UserSubscriptionRecord;
  effectivePlanId: SubscriptionTierId;
  limits: FeatureLimits;
  usage: {
    periodKey: string;
    counts: Partial<Record<FeatureKey, number>>;
  };
  campusPass: CampusPassApplicationView | null;
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
  gateway: {
    checkoutConfigured: boolean;
    webhookConfigured: boolean;
  };
}

export interface PromoValidationResponse {
  valid: boolean;
  message?: string;
  subtotalInr?: number;
  discountInr?: number;
  totalInr?: number;
  code?: string | null;
  description?: string | null;
  appliedPromo?: { code: string; description: string } | null;
}

export interface CheckoutOrderResponse {
  keyId: string;
  orderId: string;
  paymentId: string;
  amountPaise: number;
  amountInr: number;
  discountInr: number;
  currency: 'INR';
  planName: string;
}

export interface AdminOverviewMetrics {
  activeSubscriptions: number;
  focusSubscribers: number;
  scholarSubscribers: number;
  campusPassSubscribers: number;
  mrrInr: number;
  arrInr: number;
  totalRevenueInr: number;
  pendingCampusPass: number;
  failedPayments: number;
  activeCampaigns: number;
}

// ---------- Public & Member Endpoints ----------

export async function fetchPlansCatalog(): Promise<PlansCatalogResponse> {
  return apiRequest<PlansCatalogResponse>('/api/subscriptions/plans', {}, false);
}

export async function fetchMySubscription(): Promise<MySubscriptionResponse> {
  return apiRequest<MySubscriptionResponse>('/api/subscriptions/me');
}

export async function validatePromoCode(payload: {
  planId: SubscriptionTierId;
  billingCycle: BillingCycle;
  isCampusPass?: boolean;
  promoCode: string;
}): Promise<PromoValidationResponse> {
  return apiRequest<PromoValidationResponse>('/api/subscriptions/validate-promo', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createCheckoutOrder(payload: {
  planId: SubscriptionTierId;
  billingCycle: BillingCycle;
  isCampusPass?: boolean;
  promoCode?: string;
  provider?: 'razorpay' | 'stripe';
}): Promise<CheckoutOrderResponse & { checkoutUrl?: string }> {
  return apiRequest<CheckoutOrderResponse>('/api/subscriptions/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function verifyServerPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{
  success: boolean;
  message: string;
  subscription: UserSubscriptionRecord;
  invoice?: InvoiceRecord;
}> {
  return apiRequest('/api/subscriptions/verify-payment', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function cancelMySubscription(): Promise<{
  subscription: UserSubscriptionRecord;
  message: string;
}> {
  return apiRequest('/api/subscriptions/cancel', { method: 'POST' });
}

export async function resumeMySubscription(): Promise<{
  subscription: UserSubscriptionRecord;
  message: string;
}> {
  return apiRequest('/api/subscriptions/resume', { method: 'POST' });
}

export async function fetchInvoiceByNumber(
  invoiceNumber: string
): Promise<{ invoice: InvoiceRecord }> {
  return apiRequest(`/api/subscriptions/invoices/${encodeURIComponent(invoiceNumber)}`);
}

// ---------- Campus Pass Endpoints ----------

export async function submitCampusPassApplication(payload: {
  fullName: string;
  email: string;
  collegeName: string;
  studentIdBase64: string;
  feeReceiptBase64: string;
}): Promise<{ application: CampusPassApplicationView }> {
  return apiRequest('/api/campus-pass/apply', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyCampusPass(): Promise<{
  application: CampusPassApplicationView | null;
}> {
  return apiRequest('/api/campus-pass/me');
}

export async function fetchPrivateDocumentBlobUrl(docId: string): Promise<{
  url: string;
  mimeType: string;
}> {
  const headers = await authHeaders(false);
  const res = await fetch(`/api/campus-pass/documents/${encodeURIComponent(docId)}`, {
    headers,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Unable to load private document.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  return { url, mimeType: blob.type || 'application/octet-stream' };
}

export async function purgeCampusPassDocuments(appId: string): Promise<{
  application: CampusPassApplicationView;
}> {
  return apiRequest(`/api/campus-pass/applications/${encodeURIComponent(appId)}/documents`, {
    method: 'DELETE',
  });
}

// ---------- Founder-Only Session Verification ----------

export async function verifyFounderSession(): Promise<{
  authorized: boolean;
  role: string;
  email: string;
}> {
  return apiRequest('/api/founder/session');
}

// ---------- Admin Endpoints ----------

export async function fetchAdminOverview(): Promise<{
  metrics: AdminOverviewMetrics;
  gateway: { checkoutConfigured: boolean; webhookConfigured: boolean };
}> {
  return apiRequest('/api/admin/overview');
}

export async function fetchAdminCampusPassQueue(
  statusFilter = 'all'
): Promise<{ applications: Array<CampusPassApplicationView & { reviewedBy?: string }> }> {
  return apiRequest(
    `/api/admin/campus-pass?status=${encodeURIComponent(statusFilter)}`
  );
}

export async function reviewCampusPassApplication(
  userId: string,
  payload: {
    decision: CampusPassStatus;
    reviewerNote?: string;
    expiryDays?: number;
  }
): Promise<{ application: CampusPassApplicationView }> {
  return apiRequest(`/api/admin/campus-pass/${encodeURIComponent(userId)}/review`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminPlanConfig(
  planId: SubscriptionTierId,
  payload: Partial<{
    tagline: string;
    monthlyPriceInr: number;
    yearlyPriceInr: number;
    features: string[];
    limits: FeatureLimits;
    active: boolean;
  }>
): Promise<{ plan: PlanDefinition }> {
  return apiRequest(`/api/admin/plans/${encodeURIComponent(planId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminSubscriptions(): Promise<{
  subscriptions: UserSubscriptionRecord[];
  payments: PaymentRecord[];
  invoices: InvoiceRecord[];
}> {
  return apiRequest('/api/admin/subscriptions');
}

export async function overrideAdminSubscription(
  userId: string,
  payload: {
    planId: SubscriptionTierId;
    status: SubscriptionStatus;
    durationDays: number;
    email?: string;
    isCampusPass?: boolean;
  }
): Promise<{ subscription: UserSubscriptionRecord }> {
  return apiRequest(`/api/admin/subscriptions/${encodeURIComponent(userId)}/override`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchAdminCampaigns(): Promise<{ campaigns: PromoCampaign[] }> {
  return apiRequest('/api/admin/campaigns');
}

export async function createAdminCampaign(payload: {
  code: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  applicablePlans: SubscriptionTierId[];
  maxRedemptions: number;
  expiresAt?: string;
}): Promise<{ campaign: PromoCampaign }> {
  return apiRequest('/api/admin/campaigns', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function toggleAdminCampaign(
  id: string,
  active: boolean
): Promise<{ campaign: PromoCampaign }> {
  return apiRequest(`/api/admin/campaigns/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
}

export async function deleteAdminCampaign(id: string): Promise<{ deleted: boolean }> {
  return apiRequest(`/api/admin/campaigns/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function fetchAdminAuditLogs(): Promise<{ logs: AuditLogEntry[] }> {
  return apiRequest('/api/admin/audit-logs');
}

export async function verifyStripeCheckout(sessionId: string): Promise<{ success: boolean; message: string }> {
  return apiRequest('/api/subscriptions/stripe/verify', {
    method: 'POST', body: JSON.stringify({ sessionId }),
  });
}
