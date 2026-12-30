import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Eye,
  GraduationCap,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sliders,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  AppView,
  AuditLogEntry,
  CampusPassApplicationView,
  CampusPassStatus,
  FeatureKey,
  InvoiceRecord,
  PaymentRecord,
  PlanDefinition,
  PromoCampaign,
  SubscriptionTierId,
  UserSubscriptionRecord,
} from '../types';
import {
  AdminOverviewMetrics,
  createAdminCampaign,
  deleteAdminCampaign,
  FeatureLabelMeta,
  fetchAdminAuditLogs,
  fetchAdminCampaigns,
  fetchAdminCampusPassQueue,
  fetchAdminOverview,
  fetchAdminSubscriptions,
  fetchPlansCatalog,
  fetchPrivateDocumentBlobUrl,
  overrideAdminSubscription,
  purgeCampusPassDocuments,
  reviewCampusPassApplication,
  toggleAdminCampaign,
  updateAdminPlanConfig,
} from '../services/subscriptionService';

interface AdminSubscriptionPanelProps {
  onNavigate: (view: AppView) => void;
}

type AdminTab = 'overview' | 'campus_pass' | 'plans' | 'subscriptions' | 'campaigns';

const FEATURE_KEYS: FeatureKey[] = [
  'ko_ai_messages',
  'live_tutor_minutes',
  'subject_faculty_sessions',
  'mock_exams',
  'ai_notes',
  'flashcard_generations',
  'video_analysis',
  'image_generation',
  'project_evaluation',
];

const STATUS_BADGE: Record<CampusPassStatus, string> = {
  not_submitted: 'bg-zinc-500/15 text-zinc-300',
  pending_review: 'bg-amber-500/15 text-amber-300',
  approved: 'bg-emerald-500/15 text-emerald-300',
  rejected: 'bg-rose-500/15 text-rose-300',
  additional_info_required: 'bg-orange-500/15 text-orange-300',
  expired: 'bg-zinc-500/15 text-zinc-300',
};

const AdminSubscriptionPanel: React.FC<AdminSubscriptionPanelProps> = ({ onNavigate }) => {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [gateway, setGateway] = useState<{ checkoutConfigured: boolean; webhookConfigured: boolean } | null>(null);
  const [applications, setApplications] = useState<
    Array<CampusPassApplicationView & { reviewedBy?: string }>
  >([]);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [plans, setPlans] = useState<PlanDefinition[]>([]);
  const [featureLabels, setFeatureLabels] = useState<Record<FeatureKey, FeatureLabelMeta>>(
    {} as Record<FeatureKey, FeatureLabelMeta>
  );
  const [subscriptions, setSubscriptions] = useState<UserSubscriptionRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [campaigns, setCampaigns] = useState<PromoCampaign[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  // Review state
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [expiryDaysMap, setExpiryDaysMap] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Private doc viewer
  const [previewDoc, setPreviewDoc] = useState<{ title: string; url: string; mimeType: string } | null>(null);

  // Plan saving state
  const [savingPlan, setSavingPlan] = useState<SubscriptionTierId | null>(null);

  // Campaign form state
  const [newCode, setNewCode] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newType, setNewType] = useState<'percent' | 'fixed'>('percent');
  const [newVal, setNewVal] = useState(20);
  const [newMax, setNewMax] = useState(100);
  const [creatingCampaign, setCreatingCampaign] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ov, queue, catalog, subsData, campData, logsData] = await Promise.all([
        fetchAdminOverview(),
        fetchAdminCampusPassQueue(statusFilter),
        fetchPlansCatalog(),
        fetchAdminSubscriptions(),
        fetchAdminCampaigns(),
        fetchAdminAuditLogs(),
      ]);
      setMetrics(ov.metrics);
      setGateway(ov.gateway);
      setApplications(queue.applications);
      setPlans(catalog.plans);
      setFeatureLabels(catalog.featureLabels);
      setSubscriptions(subsData.subscriptions);
      setPayments(subsData.payments);
      setInvoices(subsData.invoices);
      setCampaigns(campData.campaigns);
      setAuditLogs(logsData.logs);
    } catch (err: any) {
      setError(
        err?.status === 403 || err?.status === 401
          ? 'Administrator access required. Please sign in with a verified admin account.'
          : err?.message || 'Unable to load admin console.'
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    return () => {
      if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
    };
  }, [previewDoc]);

  const handleReview = async (userId: string, decision: CampusPassStatus) => {
    setBusyId(userId);
    setNotice(null);
    setError(null);
    try {
      await reviewCampusPassApplication(userId, {
        decision,
        reviewerNote: reviewNotes[userId] || '',
        expiryDays: expiryDaysMap[userId] || 365,
      });
      setNotice(`Application marked as ${decision.replace(/_/g, ' ')}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Review action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePurge = async (appId: string) => {
    setBusyId(appId);
    try {
      await purgeCampusPassDocuments(appId);
      setNotice('Verification documents purged from private vault.');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Document purge failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePreview = async (docId: string, title: string) => {
    try {
      const res = await fetchPrivateDocumentBlobUrl(docId);
      setPreviewDoc({ title, url: res.url, mimeType: res.mimeType });
    } catch (err: any) {
      setError(err?.message || 'Could not load document.');
    }
  };

  const updatePlanLocal = (
    planId: SubscriptionTierId,
    updater: (plan: PlanDefinition) => PlanDefinition
  ) => {
    setPlans((prev) => prev.map((p) => (p.id === planId ? updater(p) : p)));
  };

  const handleSavePlan = async (plan: PlanDefinition) => {
    setSavingPlan(plan.id);
    setNotice(null);
    setError(null);
    try {
      await updateAdminPlanConfig(plan.id, {
        tagline: plan.tagline,
        monthlyPriceInr: plan.monthlyPriceInr,
        yearlyPriceInr: plan.yearlyPriceInr,
        limits: plan.limits,
        active: plan.active,
      });
      setNotice(`Updated ${plan.name} pricing and feature entitlement limits.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Failed to update plan configuration.');
    } finally {
      setSavingPlan(null);
    }
  };

  const handleOverride = async (sub: UserSubscriptionRecord, planId: SubscriptionTierId) => {
    setBusyId(sub.userId);
    try {
      await overrideAdminSubscription(sub.userId, {
        planId,
        status: 'active',
        durationDays: 30,
        email: sub.email,
        isCampusPass: sub.isCampusPass,
      });
      setNotice(`Updated ${sub.email || sub.userId} to Eduko ${planId}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Override failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingCampaign(true);
    setError(null);
    try {
      await createAdminCampaign({
        code: newCode.trim().toUpperCase(),
        description: newDesc.trim() || 'Special offer',
        discountType: newType,
        discountValue: Number(newVal) || 10,
        applicablePlans: ['focus', 'focus_plus', 'scholar'],
        maxRedemptions: Number(newMax) || 0,
      });
      setNewCode('');
      setNewDesc('');
      setNotice('Promo campaign created.');
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Could not create campaign.');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const navTabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <Activity size={14} /> },
    { id: 'campus_pass', label: 'Campus Pass Queue', icon: <GraduationCap size={14} /> },
    { id: 'plans', label: 'Plans & Limits', icon: <Sliders size={14} /> },
    { id: 'subscriptions', label: 'Subscriptions & Payments', icon: <CreditCard size={14} /> },
    { id: 'campaigns', label: 'Campaigns & Audit', icon: <Tag size={14} /> },
  ];

  return (
    <div className="max-w-7xl mx-auto pb-20 space-y-6 px-1 sm:px-2">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onNavigate(AppView.PRICING)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white mb-1"
          >
            <ArrowLeft size={14} />
            Back to Pricing
          </button>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <ShieldCheck size={22} className="text-amber-300" />
            Subscription & Verification Admin Console
          </h1>
        </div>
        <button
          type="button"
          onClick={loadAll}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-white"
        >
          <RefreshCw size={14} />
          Refresh
        </button>
      </div>

      {/* Banners */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-400/30 text-sm text-rose-200 flex items-start gap-2.5">
          <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-400" />
          <span className="flex-1">{error}</span>
          <button type="button" onClick={() => setError(null)} className="opacity-60 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}
      {notice && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 text-sm text-emerald-200 flex items-start gap-2.5">
          <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-400" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="opacity-60 hover:opacity-100">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-white/[0.04] border border-white/10">
        {navTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              tab === t.id
                ? 'bg-[#00d1ff] text-zinc-950'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex items-center justify-center gap-2 text-sm text-zinc-400">
          <Loader2 size={18} className="animate-spin text-[#00d1ff]" />
          Loading admin console...
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && metrics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Active Paid Plans', value: metrics.activeSubscriptions },
                  { label: 'Est. MRR', value: `₹${metrics.mrrInr.toLocaleString('en-IN')}` },
                  { label: 'Est. ARR', value: `₹${metrics.arrInr.toLocaleString('en-IN')}` },
                  { label: 'Total Verified Revenue', value: `₹${metrics.totalRevenueInr.toLocaleString('en-IN')}` },
                  { label: 'Focus Subscribers', value: metrics.focusSubscribers },
                  { label: 'Scholar Subscribers', value: metrics.scholarSubscribers },
                  { label: 'Campus Pass Members', value: metrics.campusPassSubscribers },
                  { label: 'Pending Verifications', value: metrics.pendingCampusPass },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl bg-[#0a101d]/80 border border-white/10 p-5 space-y-1.5"
                  >
                    <p className="text-[11px] font-medium text-zinc-400">{kpi.label}</p>
                    <p className="text-2xl font-bold text-white">{kpi.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#0a101d]/80 border border-white/10 p-5 space-y-2">
                  <p className="text-sm font-bold text-white">Payment Gateway Readiness</p>
                  <p className="text-xs text-zinc-300">
                    Razorpay Checkout API:{' '}
                    <span className={gateway?.checkoutConfigured ? 'text-emerald-300' : 'text-amber-300'}>
                      {gateway?.checkoutConfigured ? 'Configured' : 'Missing server keys'}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-300">
                    Webhook Signature Secret:{' '}
                    <span className={gateway?.webhookConfigured ? 'text-emerald-300' : 'text-amber-300'}>
                      {gateway?.webhookConfigured ? 'Configured' : 'Missing RAZORPAY_WEBHOOK_SECRET'}
                    </span>
                  </p>
                </div>
                <div className="rounded-2xl bg-[#0a101d]/80 border border-white/10 p-5 space-y-2">
                  <p className="text-sm font-bold text-white">Attention Needed</p>
                  <p className="text-xs text-zinc-300">
                    Failed Payments: <strong className="text-rose-300">{metrics.failedPayments}</strong>
                  </p>
                  <p className="text-xs text-zinc-300">
                    Active Promo Campaigns:{' '}
                    <strong className="text-[#00d1ff]">{metrics.activeCampaigns}</strong>
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* CAMPUS PASS QUEUE */}
          {tab === 'campus_pass' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {['all', 'pending_review', 'additional_info_required', 'approved', 'rejected', 'expired'].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold capitalize border transition-colors ${
                        statusFilter === st
                          ? 'bg-[#00d1ff]/15 border-[#00d1ff]/40 text-[#00d1ff]'
                          : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  )
                )}
              </div>

              {applications.length === 0 ? (
                <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-10 text-center text-sm text-zinc-400">
                  No Campus Pass applications found for this filter.
                </div>
              ) : (
                <div className="space-y-4">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-base font-bold text-white">{app.fullName}</h3>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${STATUS_BADGE[app.status]}`}
                            >
                              {app.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-xs text-zinc-400 mt-1">
                            {app.email} · {app.collegeName}
                          </p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            Submitted {new Date(app.submittedAt).toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {app.studentIdDoc && !app.studentIdDoc.deletedAt && (
                            <button
                              type="button"
                              onClick={() => handlePreview(app.studentIdDoc!.docId, `${app.fullName} — Student ID`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs text-[#00d1ff] font-semibold"
                            >
                              <Eye size={13} />
                              Student ID
                            </button>
                          )}
                          {app.feeReceiptDoc && !app.feeReceiptDoc.deletedAt && (
                            <button
                              type="button"
                              onClick={() => handlePreview(app.feeReceiptDoc!.docId, `${app.fullName} — Fee Receipt`)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs text-[#00d1ff] font-semibold"
                            >
                              <Eye size={13} />
                              Fee Receipt
                            </button>
                          )}
                          {(!app.studentIdDoc?.deletedAt || !app.feeReceiptDoc?.deletedAt) && (
                            <button
                              type="button"
                              disabled={busyId === app.id}
                              onClick={() => handlePurge(app.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-xs text-rose-300 font-semibold"
                            >
                              <Trash2 size={13} />
                              Purge Docs
                            </button>
                          )}
                        </div>
                      </div>

                      {app.duplicateFlags.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 space-y-1">
                          <p className="font-bold flex items-center gap-1.5">
                            <AlertTriangle size={14} /> Duplicate Hash Alert
                          </p>
                          {app.duplicateFlags.map((f, i) => (
                            <p key={i}>• {f}</p>
                          ))}
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-white/10">
                        <input
                          type="text"
                          value={reviewNotes[app.userId] ?? app.reviewerNote ?? ''}
                          onChange={(e) =>
                            setReviewNotes((prev) => ({ ...prev, [app.userId]: e.target.value }))
                          }
                          placeholder="Reviewer note (shown to student)"
                          className="md:col-span-6 bg-white/[0.04] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-zinc-500 outline-none focus:border-[#00d1ff]/50"
                        />
                        <input
                          type="number"
                          min={30}
                          max={400}
                          value={expiryDaysMap[app.userId] ?? 365}
                          onChange={(e) =>
                            setExpiryDaysMap((prev) => ({
                              ...prev,
                              [app.userId]: Number(e.target.value) || 365,
                            }))
                          }
                          title="Approval validity (days)"
                          className="md:col-span-2 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                        />
                        <div className="md:col-span-4 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === app.userId}
                            onClick={() => handleReview(app.userId, 'approved')}
                            className="px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-xs font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.userId}
                            onClick={() => handleReview(app.userId, 'additional_info_required')}
                            className="px-3 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 text-xs font-semibold"
                          >
                            Need Info
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.userId}
                            onClick={() => handleReview(app.userId, 'rejected')}
                            className="px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold"
                          >
                            Reject
                          </button>
                          <button
                            type="button"
                            disabled={busyId === app.userId}
                            onClick={() => handleReview(app.userId, 'expired')}
                            className="px-3 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-zinc-300 text-xs font-semibold"
                          >
                            Expire
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* PLANS & 9 LIMITS EDITOR */}
          {tab === 'plans' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-bold text-white">{plan.name}</h3>
                    <button
                      type="button"
                      disabled={savingPlan === plan.id}
                      onClick={() => handleSavePlan(plan)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold disabled:opacity-50"
                    >
                      {savingPlan === plan.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Save size={13} />
                      )}
                      Save
                    </button>
                  </div>

                  {plan.id !== 'access' && (
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="text-zinc-400">Monthly (₹)</span>
                        <input
                          type="number"
                          value={plan.monthlyPriceInr}
                          onChange={(e) =>
                            updatePlanLocal(plan.id, (p) => ({
                              ...p,
                              monthlyPriceInr: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-zinc-400">Yearly (₹)</span>
                        <input
                          type="number"
                          value={plan.yearlyPriceInr}
                          onChange={(e) =>
                            updatePlanLocal(plan.id, (p) => ({
                              ...p,
                              yearlyPriceInr: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                        />
                      </label>
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                      Monthly Usage Limits
                    </p>
                    {FEATURE_KEYS.map((fk) => (
                      <div key={fk} className="flex items-center justify-between gap-2 text-xs">
                        <span className="text-zinc-300 truncate">
                          {featureLabels[fk]?.label || fk}
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={plan.limits[fk] ?? 0}
                          onChange={(e) =>
                            updatePlanLocal(plan.id, (p) => ({
                              ...p,
                              limits: { ...p.limits, [fk]: Math.max(0, Number(e.target.value) || 0) },
                            }))
                          }
                          className="w-20 bg-white/[0.04] border border-white/10 rounded-lg px-2 py-1 text-right text-white outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* SUBSCRIPTIONS & PAYMENTS */}
          {tab === 'subscriptions' && (
            <div className="space-y-6">
              <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 overflow-hidden">
                <div className="p-5 border-b border-white/10">
                  <h3 className="text-sm font-bold text-white">
                    Active & Historical Subscriptions ({subscriptions.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[680px]">
                    <thead className="bg-white/[0.02] text-zinc-400">
                      <tr>
                        <th className="py-3 px-5">Email / UID</th>
                        <th className="py-3 px-5">Plan</th>
                        <th className="py-3 px-5">Status</th>
                        <th className="py-3 px-5">Expires</th>
                        <th className="py-3 px-5 text-right">Manual Override</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {subscriptions.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-zinc-500">
                            No member subscription records yet.
                          </td>
                        </tr>
                      ) : (
                        subscriptions.map((s) => (
                          <tr key={s.userId}>
                            <td className="py-3 px-5 text-white">{s.email || s.userId}</td>
                            <td className="py-3 px-5 capitalize text-zinc-200">
                              {s.planId} {s.isCampusPass ? '(Campus)' : ''}
                            </td>
                            <td className="py-3 px-5 capitalize text-zinc-300">{s.status}</td>
                            <td className="py-3 px-5 text-zinc-400">
                              {s.currentPeriodEnd
                                ? new Date(s.currentPeriodEnd).toLocaleDateString('en-IN')
                                : 'Never'}
                            </td>
                            <td className="py-3 px-5 text-right space-x-1">
                              {(['access', 'focus', 'focus_plus', 'scholar'] as SubscriptionTierId[]).map((pid) => (
                                <button
                                  key={pid}
                                  type="button"
                                  disabled={busyId === s.userId}
                                  onClick={() => handleOverride(s, pid)}
                                  className="px-2 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] text-[10px] font-semibold uppercase text-zinc-200"
                                >
                                  {pid}
                                </button>
                              ))}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 overflow-hidden">
                <div className="p-5 border-b border-white/10">
                  <h3 className="text-sm font-bold text-white">
                    Payment Ledger ({payments.length}) · Invoices ({invoices.length})
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[680px]">
                    <thead className="bg-white/[0.02] text-zinc-400">
                      <tr>
                        <th className="py-3 px-5">User</th>
                        <th className="py-3 px-5">Order ID</th>
                        <th className="py-3 px-5">Amount</th>
                        <th className="py-3 px-5">Status</th>
                        <th className="py-3 px-5">Webhook</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {payments.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-zinc-500">
                            No payment transactions recorded yet.
                          </td>
                        </tr>
                      ) : (
                        payments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-3 px-5 text-white">{p.email}</td>
                            <td className="py-3 px-5 font-mono text-[11px] text-zinc-400">
                              {p.providerOrderId}
                            </td>
                            <td className="py-3 px-5 text-white font-semibold">₹{p.amountInr}</td>
                            <td className="py-3 px-5 uppercase text-[10px] font-bold">
                              <span
                                className={
                                  p.status === 'succeeded'
                                    ? 'text-emerald-300'
                                    : p.status === 'failed'
                                    ? 'text-rose-300'
                                    : 'text-amber-300'
                                }
                              >
                                {p.status}
                              </span>
                            </td>
                            <td className="py-3 px-5 text-zinc-400">
                              {p.verifiedByWebhook ? 'Verified' : 'Signature'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CAMPAIGNS & AUDIT LOGS */}
          {tab === 'campaigns' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-5">
                <form
                  onSubmit={handleCreateCampaign}
                  className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-6 space-y-3"
                >
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Plus size={15} className="text-[#00d1ff]" />
                    New Promo Campaign
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <input
                      type="text"
                      required
                      value={newCode}
                      onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                      placeholder="CODE (e.g. EXAM25)"
                      className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                    />
                    <select
                      value={newType}
                      onChange={(e) => setNewType(e.target.value as 'percent' | 'fixed')}
                      className="bg-[#0b1220] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                    >
                      <option value="percent">% Discount</option>
                      <option value="fixed">₹ Fixed Off</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={newVal}
                      onChange={(e) => setNewVal(Number(e.target.value) || 1)}
                      placeholder="Value"
                      className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      value={newMax}
                      onChange={(e) => setNewMax(Number(e.target.value) || 0)}
                      placeholder="Max uses (0=unlimited)"
                      className="bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-white outline-none"
                    />
                  </div>
                  <input
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Short campaign description"
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creatingCampaign}
                    className="w-full py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold"
                  >
                    {creatingCampaign ? 'Creating...' : 'Create Campaign'}
                  </button>
                </form>

                <div className="rounded-3xl bg-[#0a101d]/80 border border-white/10 p-5 space-y-3">
                  <h3 className="text-sm font-bold text-white">Active & Paused Campaigns</h3>
                  {campaigns.length === 0 ? (
                    <p className="text-xs text-zinc-500">No promo campaigns yet.</p>
                  ) : (
                    campaigns.map((c) => (
                      <div
                        key={c.id}
                        className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-white font-mono">
                            {c.code}{' '}
                            <span className="text-[#00d1ff] font-sans">
                              ({c.discountType === 'percent' ? `${c.discountValue}%` : `₹${c.discountValue}`} off)
                            </span>
                          </p>
                          <p className="text-zinc-400">
                            {c.description} · Used {c.usedCount}
                            {c.maxRedemptions > 0 ? `/${c.maxRedemptions}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleAdminCampaign(c.id, !c.active).then(loadAll)}
                            className={`px-2.5 py-1 rounded-lg font-semibold text-[10px] ${
                              c.active
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-zinc-500/20 text-zinc-300'
                            }`}
                          >
                            {c.active ? 'Active' : 'Paused'}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteAdminCampaign(c.id).then(loadAll)}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-300"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-6 rounded-3xl bg-[#0a101d]/80 border border-white/10 p-5 space-y-3 max-h-[600px] overflow-y-auto">
                <h3 className="text-sm font-bold text-white">Security & Billing Audit Log</h3>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-zinc-500">No audit events recorded yet.</p>
                ) : (
                  auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#00d1ff]">{log.action}</span>
                        <span className="text-[10px] text-zinc-500">
                          {new Date(log.createdAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-zinc-300">{log.details}</p>
                      <p className="text-[10px] text-zinc-500">
                        Actor: {log.actorEmail} ({log.actorRole})
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* Private Document Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-[300] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-3xl rounded-3xl bg-[#0b111f] border border-white/15 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <span className="text-sm font-bold text-white flex items-center gap-2">
                <Lock size={14} className="text-emerald-400" />
                {previewDoc.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4 bg-black/40 max-h-[75vh] overflow-auto flex items-center justify-center">
              {previewDoc.mimeType === 'application/pdf' ? (
                <iframe src={previewDoc.url} title={previewDoc.title} className="w-full h-[65vh] rounded-xl bg-white" />
              ) : (
                <img src={previewDoc.url} alt={previewDoc.title} className="max-h-[65vh] w-auto rounded-xl object-contain" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubscriptionPanel;
