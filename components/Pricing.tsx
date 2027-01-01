import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Crown,
  FileText,
  GraduationCap,
  Loader2,
  Lock,
  Printer,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  X,
  Zap,
} from 'lucide-react';
import {
  AppTheme,
  AppView,
  BillingCycle,
  CampusPassStatus,
  FeatureKey,
  InvoiceRecord,
  PlanDefinition,
  SubscriptionTierId,
  User,
} from '../types';
import { auth } from '../firebase';
import { initiatePayment } from '../services/paymentService';
import {
  cancelMySubscription,
  FeatureLabelMeta,
  fetchMySubscription,
  fetchPlansCatalog,
  MySubscriptionResponse,
  PlansCatalogResponse,
  resumeMySubscription,
  validatePromoCode,
  verifyStripeCheckout,
} from '../services/subscriptionService';

interface PricingProps {
  user: User | null;
  onNavigate: (view: AppView) => void;
  initialTab?: 'plans' | 'billing';
  appTheme?: AppTheme;
}

const FEATURE_ORDER: FeatureKey[] = [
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

const TIER_RANK: Record<SubscriptionTierId, number> = {
  access: 0,
  focus: 1,
  focus_plus: 2,
  scholar: 3,
};

const CAMPUS_STATUS_META: Record<
  CampusPassStatus,
  { label: string; badgeClass: string; desc: string }
> = {
  not_submitted: {
    label: 'Verification Required',
    badgeClass: 'bg-[#00d1ff]/10 border-[#00d1ff]/30 text-[#00d1ff]',
    desc: 'Upload your Student ID and latest college fee receipt to unlock Scholar Annual at ₹2,899/year.',
  },
  pending_review: {
    label: 'Pending Review',
    badgeClass: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
    desc: 'Your documents are in our private verification queue.',
  },
  approved: {
    label: 'Verified Student',
    badgeClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300',
    desc: 'Approved for Campus Pass Annual checkout at ₹2,899/year (save ₹600).',
  },
  rejected: {
    label: 'Not Approved',
    badgeClass: 'bg-rose-500/15 border-rose-400/35 text-rose-300',
    desc: 'Please check reviewer feedback and resubmit valid documents.',
  },
  additional_info_required: {
    label: 'Action Needed',
    badgeClass: 'bg-amber-500/15 border-amber-400/35 text-amber-300',
    desc: 'Additional information or clearer documents are required.',
  },
  expired: {
    label: 'Expired',
    badgeClass: 'bg-zinc-500/15 border-zinc-400/30 text-zinc-300',
    desc: 'Your previous verification expired. Re-verify to renew at the student rate.',
  },
};

const FAQ_ITEMS = [
  {
    q: 'How is my payment verified before my plan unlocks?',
    a: 'Every checkout order is created on the server with authoritative pricing. Paid access unlocks only after Razorpay cryptographic signature verification (HMAC-SHA256) or a verified payment webhook confirms your transaction.',
  },
  {
    q: 'What is the difference between Scholar Annual and Campus Pass?',
    a: 'Both plans grant the exact same full Eduko Scholar annual entitlements. Campus Pass is ₹2,899/year (saving ₹600 compared to ₹3,499/year) for currently enrolled students who verify both a valid Student ID and latest fee receipt.',
  },
  {
    q: 'What happens when I cancel my membership?',
    a: 'Cancelling disables future renewal and keeps your current paid access active until the end of your already-paid billing period. You can resume renewal anytime before that date.',
  },
  {
    q: 'Are my uploaded student ID documents kept private?',
    a: 'Yes. Campus Pass verification files are stored in a private vault and never exposed publicly. Only authorized reviewers can inspect them during enrollment verification.',
  },
];

const formatDate = (iso?: string | null) => {
  if (!iso) return 'Never expires';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const Pricing: React.FC<PricingProps> = ({
  user,
  onNavigate,
  initialTab = 'plans',
}) => {
  const [provider, setProvider] = useState<'razorpay' | 'stripe'>('razorpay');
  const [activeTab, setActiveTab] = useState<'plans' | 'billing'>(initialTab);
  const [catalog, setCatalog] = useState<PlansCatalogResponse | null>(null);
  const [me, setMe] = useState<MySubscriptionResponse | null>(null);
  const [authExpired, setAuthExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [promoInput, setPromoInput] = useState('');
  const [promoState, setPromoState] = useState<{
    code?: string;
    valid?: boolean;
    message?: string;
    discountInr?: number;
  } | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<{ success: boolean; message: string } | null>(
    null
  );
  const [managingSub, setManagingSub] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<InvoiceRecord | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const isSignedIn = Boolean(user && user.id !== 'guest');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const session = params.get('stripe_session');
    if (params.has('stripe_cancelled')) {
      setStatusBanner({ success: false, message: 'Stripe checkout was cancelled.' });
      window.history.replaceState({}, '', window.location.pathname);
    }
    if (!session || !isSignedIn) return;
    let active = true;
    (async () => {
      try {
        if (typeof auth.authStateReady === 'function') await auth.authStateReady();
        const result = await verifyStripeCheckout(session);
        if (active) {
          setStatusBanner({ success: result.success, message: result.message });
          setActiveTab('billing');
          await loadData();
        }
      } catch (err: any) {
        if (active) setStatusBanner({ success: false, message: err?.message || 'Payment verification failed.' });
      } finally {
        if (active) window.history.replaceState({}, '', window.location.pathname);
      }
    })();
    return () => { active = false; };
  }, [isSignedIn]);


  const loadData = useCallback(async () => {
    setLoading(true);
    setAuthExpired(false);
    try {
      const plansData = await fetchPlansCatalog();
      setCatalog(plansData);
      if (!plansData.gateway.checkoutConfigured && plansData.gateway.stripeConfigured) setProvider('stripe');

      if (isSignedIn) {
        if (typeof auth.authStateReady === 'function') {
          await auth.authStateReady();
        }
        if (!auth.currentUser) {
          setMe(null);
          setAuthExpired(true);
          return;
        }
        try {
          const subData = await fetchMySubscription();
          setMe(subData);
        } catch (subErr: any) {
          if (subErr?.status === 401) {
            setMe(null);
            setAuthExpired(true);
          } else {
            throw subErr;
          }
        }
      } else {
        setMe(null);
      }
    } catch (err: any) {
      setStatusBanner({
        success: false,
        message: err?.message || 'Unable to load subscription plans right now.',
      });
    } finally {
      setLoading(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activePlanId: SubscriptionTierId = me?.effectivePlanId || 'access';
  const campusPassStatus: CampusPassStatus = me?.campusPass?.status || 'not_submitted';
  const isCampusApproved = useMemo(() => {
    if (campusPassStatus !== 'approved') return false;
    if (!me?.campusPass?.expiresAt) return true;
    return new Date(me.campusPass.expiresAt).getTime() > Date.now();
  }, [campusPassStatus, me?.campusPass?.expiresAt]);

  const plans = catalog?.plans || [];
  const accessPlan = plans.find((p) => p.id === 'access');
  const monthlyPlans = useMemo(
    () =>
      (['focus', 'focus_plus', 'scholar'] as SubscriptionTierId[])
        .map((id) => plans.find((p) => p.id === id))
        .filter((p): p is PlanDefinition => Boolean(p)),
    [plans]
  );
  const scholarPlan = plans.find((p) => p.id === 'scholar');

  const scholarAnnualPrice =
    catalog?.campusPass?.scholarAnnualPriceInr ?? scholarPlan?.yearlyPriceInr ?? 3499;
  const campusPrice = catalog?.campusPass?.priceInr ?? 2899;
  const campusSavings =
    catalog?.campusPass?.savingsInr ?? Math.max(0, scholarAnnualPrice - campusPrice);
  const featureLabels = catalog?.featureLabels || ({} as Record<FeatureKey, FeatureLabelMeta>);
  const statusMeta = CAMPUS_STATUS_META[campusPassStatus];

  const handleApplyPromo = async () => {
    if (!isSignedIn || authExpired) {
      onNavigate(AppView.LOGIN);
      return;
    }
    const clean = promoInput.trim().toUpperCase();
    if (!clean) return;
    setCheckingPromo(true);
    setPromoState(null);
    try {
      const res = await validatePromoCode({
        planId: 'scholar',
        billingCycle: 'monthly',
        isCampusPass: false,
        promoCode: clean,
      });
      const resolvedCode = res.appliedPromo?.code || res.code || clean;
      if (res.valid) {
        setPromoState({
          code: resolvedCode,
          valid: true,
          message: `Code ${resolvedCode} applied (₹${res.discountInr || 0} off on Scholar Monthly).`,
          discountInr: res.discountInr,
        });
      } else {
        setPromoState({
          valid: false,
          message: res.message || 'Promo code is not valid for this plan.',
        });
      }
    } catch (err: any) {
      setPromoState({ valid: false, message: err?.message || 'Unable to validate promo code.' });
    } finally {
      setCheckingPromo(false);
    }
  };

  const handleCheckout = async (
    planId: SubscriptionTierId,
    cycle: BillingCycle,
    isCampusPass = false
  ) => {
    if (!isSignedIn || !user || authExpired) {
      onNavigate(AppView.LOGIN);
      return;
    }
    if (planId === 'access') return;
    if (isCampusPass && !isCampusApproved) {
      onNavigate(AppView.CAMPUS_PASS);
      return;
    }

    const lockKey = isCampusPass ? 'campus_pass' : `${planId}_${cycle}`;
    setIsProcessing(lockKey);
    setStatusBanner(null);

    const result = await initiatePayment({
      planId,
      billingCycle: isCampusPass ? 'yearly' : cycle,
      isCampusPass,
      promoCode: !isCampusPass && promoState?.valid ? promoState.code : undefined,
      user,
      provider,
    });

    setStatusBanner({ success: result.success, message: result.message });
    setIsProcessing(null);
    if (result.success) {
      await loadData();
      setActiveTab('billing');
    }
  };

  const handleConfirmCancel = async () => {
    setManagingSub(true);
    setStatusBanner(null);
    try {
      const res = await cancelMySubscription();
      setStatusBanner({ success: true, message: res.message });
      setShowCancelConfirm(false);
      await loadData();
    } catch (err: any) {
      setStatusBanner({
        success: false,
        message: err?.message || 'Could not cancel subscription.',
      });
    } finally {
      setManagingSub(false);
    }
  };

  const handleResumeSubscription = async () => {
    setManagingSub(true);
    setStatusBanner(null);
    try {
      const res = await resumeMySubscription();
      setStatusBanner({ success: true, message: res.message });
      await loadData();
    } catch (err: any) {
      setStatusBanner({
        success: false,
        message: err?.message || 'Could not resume subscription.',
      });
    } finally {
      setManagingSub(false);
    }
  };

  const getTierIcon = (id: SubscriptionTierId) => {
    if (id === 'scholar') return <Crown size={20} className="text-amber-300" />;
    if (id === 'focus_plus') return <Sparkles size={20} className="text-[#00d1ff]" />;
    if (id === 'focus') return <Zap size={20} className="text-[#00d1ff]" />;
    return <Star size={20} className="text-zinc-400" />;
  };

  const getPlanDisplayName = (id: SubscriptionTierId) => {
    if (id === 'focus_plus') return 'Eduko Focus Plus';
    if (id === 'focus') return 'Eduko Focus';
    if (id === 'scholar') return 'Eduko Scholar';
    return 'Eduko Access';
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <Loader2 size={18} className="animate-spin text-[#00d1ff]" />
          Loading plans & membership details...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto pb-20 space-y-10 px-1 sm:px-2">
      {/* Hero & Top Navigation */}
      <div className="text-center space-y-5 max-w-3xl mx-auto pt-2">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-semibold uppercase tracking-[0.14em] bg-[#00d1ff]/10 border border-[#00d1ff]/30 text-[#00d1ff]">
          <Sparkles size={13} />
          Eduko Membership
        </span>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1] text-white">
          Your next chapter starts with the right{' '}
          <span className="text-[#00d1ff]">learning plan</span>.
        </h1>
        <p className="text-sm sm:text-base max-w-2xl mx-auto text-zinc-400">
          One platform. Every subject. A learning experience built around you.
        </p>

        {/* Primary View Switcher */}
        <div className="inline-flex items-center p-1 rounded-2xl bg-white/[0.04] border border-white/10 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setActiveTab('plans')}
            className={`px-5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'plans'
                ? 'bg-[#00d1ff] text-zinc-950 shadow-lg shadow-cyan-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Compare Plans
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className={`px-5 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'billing'
                ? 'bg-[#00d1ff] text-zinc-950 shadow-lg shadow-cyan-500/20'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <CreditCard size={13} />
            My Membership & Billing
          </button>
        </div>

        {isSignedIn && !authExpired && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-zinc-300">
              Current plan:{' '}
              <strong className="font-semibold text-white">
                {getPlanDisplayName(activePlanId)}
                {me?.subscription.isCampusPass ? ' · Campus Pass' : ''}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => onNavigate(AppView.CAMPUS_PASS)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#00d1ff]/10 hover:bg-[#00d1ff]/20 border border-[#00d1ff]/30 text-[#00d1ff] font-medium transition-colors cursor-pointer"
            >
              <GraduationCap size={14} />
              Campus Pass Portal
            </button>
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {statusBanner && (
        <div
          className={`max-w-3xl mx-auto p-4 rounded-2xl border flex items-start gap-3 text-sm backdrop-blur-xl ${
            statusBanner.success
              ? 'bg-emerald-500/12 border-emerald-400/30 text-emerald-200'
              : 'bg-rose-500/12 border-rose-400/30 text-rose-200'
          }`}
        >
          {statusBanner.success ? (
            <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-400" />
          ) : (
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-400" />
          )}
          <span className="flex-1">{statusBanner.message}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="opacity-60 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Checkout Readiness Notice */}
      {catalog?.gateway.stripeConfigured && (
        <label className="flex items-center gap-3 text-sm text-zinc-200">
          Payment gateway
          <select value={provider} onChange={e => setProvider(e.target.value as 'razorpay' | 'stripe')} className="rounded-xl border border-white/15 bg-[#111923] px-3 py-2">
            <option value="razorpay" disabled={!catalog.gateway.checkoutConfigured}>Razorpay · INR / UPI</option>
            <option value="stripe">Stripe · international cards</option>
          </select>
        </label>
      )}
      {catalog && !catalog.gateway.checkoutConfigured && !catalog.gateway.stripeConfigured && (
        <div className="max-w-3xl mx-auto p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-start gap-3 text-xs text-amber-200">
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-400" />
          <span>
            Live INR/UPI checkout requires Razorpay keys configured on the server. All plan limits,
            Campus Pass verification, and billing history are ready.
          </span>
        </div>
      )}

      {activeTab === 'plans' ? (
        <div className="space-y-12">
          {/* Free Baseline Strip: Eduko Access */}
          {accessPlan && (
            <div className="card-glass rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center shrink-0">
                  <Star size={19} className="text-[#00d1ff]" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-white">{accessPlan.name}</h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-white/[0.06] border border-white/10 text-zinc-300">
                      ₹0 · Free forever
                    </span>
                    {activePlanId === 'access' && isSignedIn && !authExpired && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                        Current Plan
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm mt-1 text-zinc-400">
                    {accessPlan.tagline} — essential Ko AI chat, starter notes, flashcards, past
                    papers, and study planning with no card required.
                  </p>
                </div>
              </div>
              {(!isSignedIn || authExpired) && (
                <button
                  type="button"
                  onClick={() => onNavigate(AppView.LOGIN)}
                  className="shrink-0 px-5 py-2.5 rounded-xl text-xs font-semibold border border-white/15 bg-white/[0.05] hover:bg-white/[0.1] text-white transition-colors cursor-pointer"
                >
                  Start Free Account
                </button>
              )}
            </div>
          )}

          {/* Monthly Plans (3 Cards) */}
          <section className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Monthly Memberships
              </h2>
              <p className="text-xs sm:text-sm mt-1 text-zinc-400">
                Flexible month-to-month access. Upgrade, switch, or cancel anytime before renewal.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
              {monthlyPlans.map((plan) => {
                const isRecommended = plan.id === 'focus_plus' || Boolean(plan.popular);
                const isCurrent =
                  plan.id === activePlanId && me?.subscription.billingCycle === 'monthly';
                const lockKey = `${plan.id}_monthly`;
                const isBusy = isProcessing === lockKey;

                return (
                  <div
                    key={plan.id}
                    className={`relative rounded-3xl p-6 sm:p-7 flex flex-col backdrop-blur-xl transition-all ${
                      isRecommended
                        ? 'bg-[#0a1426]/90 border-2 border-[#00d1ff]/60 shadow-[0_0_45px_rgba(0,209,255,0.12)]'
                        : 'card-glass hover:border-white/20'
                    }`}
                  >
                    {isRecommended && (
                      <span className="absolute -top-3 left-6 px-3 py-1 rounded-full bg-[#00d1ff] text-zinc-950 text-[10px] font-bold uppercase tracking-wider">
                        Most Popular
                      </span>
                    )}
                    {isCurrent && (
                      <span className="absolute top-5 right-5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10px] font-semibold uppercase tracking-wider">
                        Active
                      </span>
                    )}

                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center border ${
                          plan.id === 'scholar'
                            ? 'bg-amber-500/10 border-amber-400/25'
                            : 'bg-[#00d1ff]/10 border-[#00d1ff]/25'
                        }`}
                      >
                        {getTierIcon(plan.id)}
                      </div>
                      <div>
                        <h3 className="text-lg font-bold tracking-tight text-white">{plan.name}</h3>
                        <p className="text-xs text-zinc-400">{plan.tagline}</p>
                      </div>
                    </div>

                    <div className="my-4">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-4xl font-bold tracking-tight text-white">
                          ₹{plan.monthlyPriceInr.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-zinc-400">/month</span>
                      </div>
                      <p className="text-xs mt-1 text-zinc-400">
                        Server-verified Razorpay checkout · UPI & cards
                      </p>
                    </div>

                    <ul className="space-y-2.5 mb-7 flex-1">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5 text-sm text-zinc-200">
                          <Check
                            size={16}
                            className={`shrink-0 mt-0.5 ${
                              plan.id === 'scholar' ? 'text-amber-300' : 'text-[#00d1ff]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      disabled={isCurrent || isBusy || !plan.active}
                      onClick={() => handleCheckout(plan.id, 'monthly', false)}
                      className={`w-full py-3.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer disabled:cursor-default ${
                        isCurrent
                          ? 'bg-white/[0.06] border border-white/10 text-zinc-400'
                          : isRecommended
                          ? 'bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 shadow-lg shadow-cyan-500/20'
                          : 'bg-white/10 hover:bg-white/20 border border-white/15 text-white'
                      }`}
                    >
                      {isBusy && <Loader2 size={14} className="animate-spin" />}
                      {isCurrent
                        ? 'Current Active Plan'
                        : TIER_RANK[plan.id] > TIER_RANK[activePlanId]
                        ? `Choose ${plan.name}`
                        : `Switch to ${plan.name}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Annual Memberships (2 Cards: Scholar Annual + Campus Pass) */}
          <section className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Annual Memberships
              </h2>
              <p className="text-xs sm:text-sm mt-1 text-zinc-400">
                Full-year Scholar access with substantial savings — including verified student
                pricing via Eduko Campus Pass.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {/* Scholar Annual */}
              <div className="card-glass rounded-3xl p-6 sm:p-8 flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-400/25 flex items-center justify-center">
                      <Crown size={20} className="text-amber-300" />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">Eduko Scholar Annual</h3>
                      <p className="text-xs text-zinc-400">Best value for full-year preparation</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-white/[0.06] border border-white/10 text-zinc-300">
                    12 Months
                  </span>
                </div>

                <div className="my-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight text-white">
                      ₹{scholarAnnualPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-zinc-400">/year</span>
                  </div>
                  <p className="text-xs text-emerald-300 font-medium mt-1">
                    Works out to ₹{Math.round(scholarAnnualPrice / 12)}/month billed annually
                  </p>
                </div>

                <ul className="space-y-2.5 mb-7 flex-1 text-sm text-zinc-200">
                  <li className="flex items-start gap-2.5">
                    <Check size={16} className="shrink-0 mt-0.5 text-amber-300" />
                    <span>All Eduko Scholar limits refreshed every month for 12 cycles</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check size={16} className="shrink-0 mt-0.5 text-amber-300" />
                    <span>Extended live tutoring, subject faculty, video analysis & image studio</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check size={16} className="shrink-0 mt-0.5 text-amber-300" />
                    <span>No student ID verification required — activate immediately</span>
                  </li>
                </ul>

                <button
                  type="button"
                  disabled={
                    isProcessing === 'scholar_yearly' ||
                    (activePlanId === 'scholar' &&
                      me?.subscription.billingCycle === 'yearly' &&
                      !me?.subscription.isCampusPass)
                  }
                  onClick={() => handleCheckout('scholar', 'yearly', false)}
                  className="w-full py-3.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isProcessing === 'scholar_yearly' && (
                    <Loader2 size={14} className="animate-spin" />
                  )}
                  Choose Scholar Annual — ₹{scholarAnnualPrice.toLocaleString('en-IN')}
                </button>
              </div>

              {/* Campus Pass Annual */}
              <div className="rounded-3xl bg-gradient-to-br from-[#0c1a30]/95 via-[#091323]/95 to-[#0b1520]/95 border-2 border-[#00d1ff]/45 p-6 sm:p-8 flex flex-col relative shadow-[0_0_40px_rgba(0,209,255,0.1)]">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#00d1ff]/15 border border-[#00d1ff]/35 text-[#00d1ff] flex items-center justify-center">
                      <GraduationCap size={21} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">Eduko Campus Pass</h3>
                      <p className="text-xs text-zinc-400">Verified college student annual pass</p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full border text-[10px] font-semibold uppercase tracking-wide ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                <div className="my-4">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-4xl font-bold tracking-tight text-white">
                      ₹{campusPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-zinc-400">/year</span>
                    <span className="text-sm line-through text-zinc-500">
                      ₹{scholarAnnualPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-[#00d1ff] mt-1">
                    Save ₹{campusSavings.toLocaleString('en-IN')} compared to Scholar Annual
                  </p>
                </div>

                <p className="text-xs sm:text-sm leading-relaxed mb-5 text-zinc-300">
                  {statusMeta.desc}
                </p>

                <ul className="space-y-2 mb-7 flex-1 text-sm text-zinc-200">
                  <li className="flex items-start gap-2.5">
                    <Check size={16} className="shrink-0 mt-0.5 text-[#00d1ff]" />
                    <span>Identical full Scholar Annual benefits at student pricing</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Lock size={14} className="shrink-0 mt-1 text-[#00d1ff]" />
                    <span>Requires both valid Student ID & latest fee receipt</span>
                  </li>
                </ul>

                {isCampusApproved ? (
                  <button
                    type="button"
                    disabled={isProcessing === 'campus_pass'}
                    onClick={() => handleCheckout('scholar', 'yearly', true)}
                    className="w-full py-3.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer disabled:opacity-60"
                  >
                    {isProcessing === 'campus_pass' && (
                      <Loader2 size={14} className="animate-spin" />
                    )}
                    Complete Campus Pass Checkout — ₹{campusPrice.toLocaleString('en-IN')}
                    <ArrowRight size={14} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate(AppView.CAMPUS_PASS)}
                    className="w-full py-3.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg shadow-cyan-500/20 cursor-pointer"
                  >
                    {campusPassStatus === 'not_submitted'
                      ? 'Verify Student Status to Unlock'
                      : 'View Verification Status'}
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Promo Code Bar */}
          <div className="max-w-xl mx-auto card-glass rounded-2xl p-4 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Tag size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder="Have a promo code? (e.g. LAUNCH20)"
                  className="w-full rounded-xl pl-10 pr-4 py-2.5 text-xs bg-white/[0.04] border border-white/10 text-white placeholder:text-zinc-500 outline-none focus:border-[#00d1ff]/60"
                />
              </div>
              <button
                type="button"
                onClick={handleApplyPromo}
                disabled={checkingPromo || !promoInput.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 disabled:opacity-40 text-zinc-950 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {checkingPromo && <Loader2 size={14} className="animate-spin" />}
                Apply Code
              </button>
            </div>
            {promoState && (
              <p
                className={`text-xs ${
                  promoState.valid ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {promoState.message}
              </p>
            )}
          </div>

          {/* Feature Comparison Table (Server Catalog Driven) */}
          <section className="card-glass rounded-3xl overflow-hidden">
            <div className="p-6 border-b border-white/10">
              <h3 className="text-lg font-bold text-white">Monthly Entitlement Comparison</h3>
              <p className="text-xs mt-1 text-zinc-400">
                All limits are authoritative on the server and reset each billing cycle.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm min-w-[660px]">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.02]">
                    <th className="py-4 px-6 font-semibold text-zinc-400">Feature</th>
                    {plans.map((p) => (
                      <th
                        key={p.id}
                        className={`py-4 px-5 font-bold ${
                          p.id === 'focus_plus' ? 'text-[#00d1ff]' : 'text-white'
                        }`}
                      >
                        {p.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {FEATURE_ORDER.map((fk) => (
                    <tr key={fk} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-6 font-medium text-zinc-200">
                        {featureLabels[fk]?.label || fk}
                      </td>
                      {plans.map((p) => (
                        <td key={p.id} className="py-3.5 px-5 font-semibold text-white tabular-nums">
                          {(p.limits[fk] ?? 0).toLocaleString('en-IN')}{' '}
                          <span className="font-normal text-xs text-zinc-500">
                            {featureLabels[fk]?.unit?.trim() ||
                              (fk === 'live_tutor_minutes' ? 'min/mo' : '/mo')}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Trust Row & FAQ */}
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-zinc-400">
              <span className="flex items-center gap-2">
                <ShieldCheck size={16} className="text-emerald-400" />
                Server-verified Razorpay signatures & webhooks
              </span>
              <span className="flex items-center gap-2">
                <CreditCard size={16} className="text-[#00d1ff]" />
                UPI, cards, and netbanking
              </span>
              <span className="flex items-center gap-2">
                <Check size={16} className="text-amber-300" />
                Cancel anytime before renewal
              </span>
            </div>

            <div className="max-w-3xl mx-auto space-y-2.5">
              <h3 className="text-lg font-bold text-center text-white mb-4">
                Frequently Asked Questions
              </h3>
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="card-glass rounded-2xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-white cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        size={16}
                        className={`shrink-0 transition-transform text-zinc-400 ${
                          isOpen ? 'rotate-180 text-[#00d1ff]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed text-zinc-400">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* MY MEMBERSHIP & BILLING CENTRE */
        <div className="space-y-8">
          {!isSignedIn || authExpired || !me ? (
            <div className="card-glass rounded-3xl p-10 text-center space-y-4">
              <Lock size={26} className="mx-auto text-[#00d1ff]" />
              <h2 className="text-xl font-bold text-white">
                {authExpired
                  ? 'Please sign in again to access billing'
                  : 'Sign in to view your membership & billing'}
              </h2>
              <p className="text-sm max-w-md mx-auto text-zinc-400">
                Access your active subscription, monthly usage allowances, payment history, and
                printable invoices securely.
              </p>
              <button
                type="button"
                onClick={() => onNavigate(AppView.LOGIN)}
                className="px-6 py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold uppercase tracking-wider cursor-pointer shadow-lg shadow-cyan-500/20"
              >
                Sign In to Continue
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                {/* Active Plan Status */}
                <div className="xl:col-span-5 card-glass rounded-3xl p-6 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-bold text-white flex items-center gap-2">
                        <CreditCard size={18} className="text-[#00d1ff]" />
                        Active Membership
                      </h2>
                      <button
                        type="button"
                        onClick={loadData}
                        className="p-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-zinc-300 transition-colors cursor-pointer"
                        aria-label="Refresh billing status"
                      >
                        <RefreshCw size={14} />
                      </button>
                    </div>

                    {me.subscription.status === 'past_due' && (
                      <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-400/30 text-xs text-rose-200 flex items-start gap-2">
                        <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-400" />
                        <span>
                          {me.subscription.lastPaymentError ||
                            'Your last payment could not be completed. Please retry checkout to maintain access.'}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                        <p className="text-zinc-500 mb-1">Plan</p>
                        <p className="font-semibold text-white">
                          {getPlanDisplayName(activePlanId)}
                          {me.subscription.isCampusPass ? ' · Campus' : ''}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                        <p className="text-zinc-500 mb-1">Status</p>
                        <p className="font-semibold text-white capitalize">
                          {me.subscription.cancelAtPeriodEnd
                            ? 'Cancelling at end'
                            : me.subscription.status.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                        <p className="text-zinc-500 mb-1">Billing Cycle</p>
                        <p className="font-semibold text-white capitalize">
                          {activePlanId === 'access' ? 'Free Forever' : me.subscription.billingCycle}
                        </p>
                      </div>
                      <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10">
                        <p className="text-zinc-500 mb-1 flex items-center gap-1">
                          <Calendar size={12} /> Renewal / Expiry
                        </p>
                        <p className="font-semibold text-white">
                          {formatDate(me.subscription.currentPeriodEnd)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2.5 pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setActiveTab('plans')}
                      className="flex-1 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold cursor-pointer shadow-lg shadow-cyan-500/20"
                    >
                      {activePlanId === 'access' ? 'Upgrade Plan' : 'Change Plan'}
                    </button>
                    {activePlanId !== 'access' &&
                      (me.subscription.cancelAtPeriodEnd ? (
                        <button
                          type="button"
                          disabled={managingSub}
                          onClick={handleResumeSubscription}
                          className="flex-1 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-300 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          {managingSub ? 'Updating...' : 'Resume Renewal'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={managingSub}
                          onClick={() => setShowCancelConfirm(true)}
                          className="flex-1 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/30 text-rose-300 text-xs font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Cancel Plan
                        </button>
                      ))}
                  </div>
                </div>

                {/* Live Usage Meters */}
                <div className="xl:col-span-7 card-glass rounded-3xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-white">Monthly Usage Allowances</h2>
                    <span className="text-[11px] font-medium text-zinc-400">
                      Cycle: {me.usage.periodKey}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {FEATURE_ORDER.map((fk) => {
                      const used = me.usage.counts[fk] || 0;
                      const limit = me.limits[fk] ?? 0;
                      const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
                      const nearLimit = pct >= 85;
                      return (
                        <div
                          key={fk}
                          className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium text-zinc-300 truncate">
                              {featureLabels[fk]?.label || fk}
                            </span>
                            <span
                              className={`text-[11px] font-bold shrink-0 tabular-nums ${
                                nearLimit ? 'text-rose-300' : 'text-[#00d1ff]'
                              }`}
                            >
                              {used}/{limit}
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                nearLimit ? 'bg-rose-400' : 'bg-[#00d1ff]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Payment History & Invoices */}
              <section className="card-glass rounded-3xl overflow-hidden">
                <div className="p-6 border-b border-white/10 flex items-center gap-2.5">
                  <Receipt size={18} className="text-[#00d1ff]" />
                  <div>
                    <h3 className="text-lg font-bold text-white">Payment History & Invoices</h3>
                    <p className="text-xs text-zinc-400">
                      Every verified payment creates an itemized receipt you can print or save as PDF.
                    </p>
                  </div>
                </div>

                {me.payments.length === 0 ? (
                  <div className="p-10 text-center text-sm text-zinc-400">
                    No payment records yet. Eduko Access is free forever with no card required.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[680px]">
                      <thead>
                        <tr className="border-b border-white/10 bg-white/[0.02] text-zinc-400">
                          <th className="py-3.5 px-6 font-semibold">Date</th>
                          <th className="py-3.5 px-6 font-semibold">Plan</th>
                          <th className="py-3.5 px-6 font-semibold">Amount</th>
                          <th className="py-3.5 px-6 font-semibold">Method</th>
                          <th className="py-3.5 px-6 font-semibold">Status</th>
                          <th className="py-3.5 px-6 font-semibold">Order Ref</th>
                          <th className="py-3.5 px-6 font-semibold text-right">Invoice</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {me.payments.map((p) => {
                          const inv = me.invoices.find((i) => i.paymentId === p.id);
                          return (
                            <tr key={p.id} className="hover:bg-white/[0.02]">
                              <td className="py-3.5 px-6 text-zinc-300">
                                {formatDate(p.createdAt)}
                              </td>
                              <td className="py-3.5 px-6 font-medium text-white">
                                {getPlanDisplayName(p.planId)} ({p.billingCycle})
                                {p.isCampusPass ? ' · Campus Pass' : ''}
                              </td>
                              <td className="py-3.5 px-6 font-semibold text-white tabular-nums">
                                ₹{p.amountInr.toLocaleString('en-IN')}
                              </td>
                              <td className="py-3.5 px-6 capitalize text-zinc-400">
                                {p.paymentMethod || 'Razorpay'}
                              </td>
                              <td className="py-3.5 px-6">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                                    p.status === 'succeeded'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : p.status === 'failed' || p.status === 'refunded'
                                      ? 'bg-rose-500/15 text-rose-300'
                                      : 'bg-amber-500/15 text-amber-300'
                                  }`}
                                >
                                  {p.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-6 font-mono text-[11px] text-zinc-400">
                                {p.providerOrderId}
                              </td>
                              <td className="py-3.5 px-6 text-right">
                                {inv ? (
                                  <button
                                    type="button"
                                    onClick={() => setActiveInvoice(inv)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00d1ff]/15 hover:bg-[#00d1ff]/25 text-[#00d1ff] font-semibold cursor-pointer"
                                  >
                                    <FileText size={13} />
                                    View
                                  </button>
                                ) : (
                                  <span className="text-zinc-500">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      )}

      {/* Cancel Subscription Confirmation Modal */}
      {showCancelConfirm && me && (
        <div
          className="fixed inset-0 z-[300] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowCancelConfirm(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-[#0c1220] border border-white/15 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-base font-bold text-white">
                  Cancel {getPlanDisplayName(activePlanId)}?
                </h4>
                <p className="text-xs mt-1 leading-relaxed text-zinc-400">
                  Your paid benefits stay active until{' '}
                  <strong className="text-white">
                    {formatDate(me.subscription.currentPeriodEnd)}
                  </strong>
                  . After that date, your account moves to the free Eduko Access plan with no
                  further charges.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Keep My Plan
              </button>
              <button
                type="button"
                disabled={managingSub}
                onClick={handleConfirmCancel}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {managingSub ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Invoice Modal */}
      {activeInvoice && (
        <div
          className="fixed inset-0 z-[300] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveInvoice(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-[#0c1220] border border-white/15 p-6 sm:p-8 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#00d1ff]">
                  eduko.ai Tax Invoice
                </p>
                <h4 className="text-xl font-bold text-white mt-1">
                  {activeInvoice.invoiceNumber}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-zinc-400 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-zinc-500">Billed To</p>
                <p className="font-semibold text-white mt-0.5">{activeInvoice.customerName}</p>
                <p className="text-zinc-400">{activeInvoice.customerEmail}</p>
              </div>
              <div className="text-right">
                <p className="text-zinc-500">Issued Date</p>
                <p className="font-semibold text-white mt-0.5">
                  {formatDate(activeInvoice.issuedAt)}
                </p>
                <p className="text-zinc-400 mt-1">
                  Period: {formatDate(activeInvoice.periodStart)} –{' '}
                  {formatDate(activeInvoice.periodEnd)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5 text-xs">
              <div className="flex justify-between text-zinc-300">
                <span>
                  {activeInvoice.planName} ({activeInvoice.billingCycle})
                </span>
                <span className="font-semibold text-white">
                  ₹{activeInvoice.subtotalInr.toLocaleString('en-IN')}
                </span>
              </div>
              {activeInvoice.discountInr > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Discount Applied</span>
                  <span>-₹{activeInvoice.discountInr.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-400">
                <span>Taxes (inclusive)</span>
                <span>₹{activeInvoice.taxInr.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-white/10 text-sm font-bold text-white">
                <span>Total Paid (INR)</span>
                <span className="text-[#00d1ff]">
                  ₹{activeInvoice.totalInr.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer size={15} />
                Print / Save PDF
              </button>
              <button
                type="button"
                onClick={() => setActiveInvoice(null)}
                className="px-5 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pricing;
