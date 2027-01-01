import crypto from 'crypto';
import express, { Request, Response, NextFunction } from 'express';
import Razorpay from 'razorpay';
import Stripe from 'stripe';
import {
  extractBearerToken,
  isVerifiedAdmin,
  VerifiedFirebaseUser,
  verifyFirebaseIdToken,
} from './authVerify';
import {
  appendAuditLog,
  BillingCycle,
  CAMPUS_PASS_PRICE_INR,
  CampusPassStatus,
  consumeEntitlement,
  DEFAULT_PLANS,
  deletePrivateDocumentFile,
  FEATURE_LABELS,
  FeatureKey,
  getEffectivePlanId,
  getUserUsage,
  InvoiceRecord,
  loadStore,
  PaymentRecord,
  PromoCampaign,
  readPrivateDocument,
  resolveEffectiveSubscription,
  sanitizeApplicationForUser,
  saveStore,
  SCHOLAR_ANNUAL_PRICE_INR,
  SCHOLAR_MONTHLY_EQUIVALENT_INR,
  SubscriptionStatus,
  SubscriptionTierId,
  writePrivateDocument,
} from './subscriptionStore';

export interface AuthedRequest extends Request {
  firebaseUser?: VerifiedFirebaseUser;
  rawBody?: Buffer;
}

const VALID_FEATURES: FeatureKey[] = [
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

const VALID_PLANS: SubscriptionTierId[] = ['access', 'focus', 'focus_plus', 'scholar'];

function isValidPlanId(value: unknown): value is SubscriptionTierId {
  return typeof value === 'string' && (VALID_PLANS as readonly string[]).includes(value);
}

const rateBuckets = new Map<string, number[]>();
function rateLimitSensitive(maxRequests = 15, windowMs = 60_000) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const key = `${req.firebaseUser?.uid || req.ip || 'anon'}::${req.path}`;
    const now = Date.now();
    const hits = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
    if (hits.length >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests in a short time. Please wait a moment and try again.',
      });
      return;
    }
    hits.push(now);
    rateBuckets.set(key, hits);
    next();
  };
}

function safeTimingEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}


function getStripeClient(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  return key ? new Stripe(key) : null;
}

function getCheckoutOrigin(): string | null {
  try {
    const url = new URL(process.env.APP_URL || '');
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === 'localhost')) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function isStripeConfigured(): boolean {
  return Boolean(getStripeClient() && (process.env.STRIPE_WEBHOOK_SECRET || '').trim() && getCheckoutOrigin());
}

function isRazorpayConfigured(): boolean {
  return Boolean(
    (process.env.RAZORPAY_KEY_ID || '').trim() &&
      (process.env.RAZORPAY_KEY_SECRET || '').trim()
  );
}

function getRazorpayClient(): Razorpay | null {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string
): boolean | null {
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keySecret) return null;
  const expectedSig = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return safeTimingEqualHex(expectedSig, signature);
}

function sendRazorpayError(res: Response, err: any, fallbackMessage: string) {
  const statusCode = Number(err?.statusCode || err?.error?.statusCode || 0);
  const description = String(
    err?.error?.description || err?.message || fallbackMessage
  );
  if (statusCode === 401 || /auth|invalid.*key|unauthoriz/i.test(description)) {
    res.status(401).json({
      code: 'RAZORPAY_AUTH_FAILED',
      error:
        'Razorpay authentication failed (401). Verify or regenerate RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your Razorpay Dashboard and update .env / Settings > Secrets.',
    });
    return;
  }
  console.error('[Razorpay API Error]', err);
  res.status(500).json({ error: description || fallbackMessage });
}

function isWebhookConfigured(): boolean {
  return Boolean((process.env.RAZORPAY_WEBHOOK_SECRET || '').trim());
}

export async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
    return;
  }
  const user = await verifyFirebaseIdToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session token. Please sign in again.' });
    return;
  }
  req.firebaseUser = user;
  next();
}

export async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const user = await verifyFirebaseIdToken(token);
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session token.' });
    return;
  }
  if (!isVerifiedAdmin(user)) {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  req.firebaseUser = user;
  next();
}

/**
 * Centralized Feature Entitlement Engine middleware used by all AI/tool routes.
 * Authenticated callers are checked against their verified server-side plan and usage.
 * Unauthenticated guest callers receive strict Access-tier allowance keyed by IP.
 */
export function enforceEntitlement(feature: FeatureKey, units = 1) {
  return async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      const token = extractBearerToken(req.headers.authorization);
      let subjectId = '';
      let email = '';
      if (token) {
        const verified = await verifyFirebaseIdToken(token);
        if (verified) {
          req.firebaseUser = verified;
          subjectId = verified.uid;
          email = verified.email;
        }
      }
      if (!subjectId) {
        const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'guest')
          .split(',')[0]
          .trim()
          .replace(/[^a-zA-Z0-9.:_-]/g, '');
        subjectId = `guest_${ip.slice(0, 64) || 'local'}`;
        email = 'guest@eduko.ai';
      }

      const result = consumeEntitlement(subjectId, email, feature, units);
      res.setHeader('X-Eduko-Plan', result.planId);
      res.setHeader('X-Eduko-Feature-Remaining', String(result.remaining));
      res.setHeader('X-Eduko-Feature-Limit', String(result.limit));

      if (!result.allowed) {
        const meta = FEATURE_LABELS[feature];
        res.status(402).json({
          error: `Monthly ${meta.label} limit reached (${result.used}/${result.limit}) on ${result.planName}. Upgrade your plan to continue.`,
          code: 'ENTITLEMENT_LIMIT_REACHED',
          feature,
          planId: result.planId,
          used: result.used,
          limit: result.limit,
          remaining: 0,
        });
        return;
      }
      next();
    } catch (err) {
      console.error('[Entitlement Check]', err);
      res.status(503).json({ error: 'Unable to verify feature access right now.' });
    }
  };
}

function computeCanonicalPrice(
  store: ReturnType<typeof loadStore>,
  planId: SubscriptionTierId,
  billingCycle: BillingCycle,
  isCampusPass: boolean,
  promoCodeRaw?: string
): {
  subtotalInr: number;
  discountInr: number;
  totalInr: number;
  appliedPromo?: PromoCampaign;
  promoError?: string;
} {
  const plan = store.plans[planId] || DEFAULT_PLANS.access;
  let subtotalInr =
    planId === 'access'
      ? 0
      : isCampusPass
      ? CAMPUS_PASS_PRICE_INR
      : billingCycle === 'yearly'
      ? plan.yearlyPriceInr
      : plan.monthlyPriceInr;

  let discountInr = 0;
  let appliedPromo: PromoCampaign | undefined;
  let promoError: string | undefined;

  const code = String(promoCodeRaw || '').trim().toUpperCase();
  if (code && subtotalInr > 0 && !isCampusPass) {
    const camp = store.campaigns.find((c) => c.code.toUpperCase() === code);
    if (!camp || !camp.active) {
      promoError = 'Promo code is invalid or inactive.';
    } else if (camp.expiresAt && new Date(camp.expiresAt).getTime() <= Date.now()) {
      promoError = 'Promo code has expired.';
    } else if (camp.maxRedemptions > 0 && camp.usedCount >= camp.maxRedemptions) {
      promoError = 'Promo code redemption limit reached.';
    } else if (camp.applicablePlans.length > 0 && !camp.applicablePlans.includes(planId)) {
      promoError = `Promo code does not apply to ${plan.name}.`;
    } else {
      appliedPromo = camp;
      discountInr =
        camp.discountType === 'percent'
          ? Math.round((subtotalInr * Math.min(90, Math.max(0, camp.discountValue))) / 100)
          : Math.min(subtotalInr - 1, Math.max(0, Math.round(camp.discountValue)));
    }
  } else if (code && isCampusPass) {
    promoError = 'Campus Pass already includes the verified student discount (₹600 off Scholar Annual).';
  }

  return {
    subtotalInr,
    discountInr,
    totalInr: Math.max(0, subtotalInr - discountInr),
    appliedPromo,
    promoError,
  };
}

function activatePaidSubscription(
  store: ReturnType<typeof loadStore>,
  payment: PaymentRecord,
  providerPaymentId: string,
  viaWebhook: boolean,
  customerName: string
): InvoiceRecord {
  const now = new Date();
  const durationDays = payment.billingCycle === 'yearly' || payment.isCampusPass ? 365 : 30;
  const periodEnd = new Date(now.getTime() + durationDays * 86400_000);

  payment.status = 'succeeded';
  payment.providerPaymentId = providerPaymentId;
  payment.verifiedByWebhook = payment.verifiedByWebhook || viaWebhook;
  payment.updatedAt = now.toISOString();

  if (payment.promoCode) {
    const camp = store.campaigns.find(
      (c) => c.code.toUpperCase() === payment.promoCode!.toUpperCase()
    );
    if (camp) {
      camp.usedCount += 1;
      camp.updatedAt = now.toISOString();
    }
  }

  const invNum = payment.invoiceNumber || `EDK-${now.getUTCFullYear()}-${store.invoiceSeq++}`;
  payment.invoiceNumber = invNum;

  const plan = store.plans[payment.planId] || DEFAULT_PLANS.focus;
  const taxInr = Math.round(payment.amountInr - payment.amountInr / 1.18);

  let invoice = store.invoices.find((i) => i.invoiceNumber === invNum);
  if (!invoice) {
    invoice = {
      invoiceNumber: invNum,
      paymentId: payment.id,
      userId: payment.userId,
      customerName: customerName || payment.email.split('@')[0] || 'Scholar',
      customerEmail: payment.email,
      planName: payment.isCampusPass ? `${plan.name} (Campus Pass)` : plan.name,
      billingCycle: payment.isCampusPass ? 'yearly' : payment.billingCycle,
      isCampusPass: payment.isCampusPass,
      subtotalInr: payment.amountInr + payment.discountInr,
      discountInr: payment.discountInr,
      taxInr,
      totalInr: payment.amountInr,
      currency: 'INR',
      issuedAt: now.toISOString(),
      periodStart: now.toISOString(),
      periodEnd: periodEnd.toISOString(),
    };
    store.invoices.unshift(invoice);
  }

  store.subscriptions[payment.userId] = {
    userId: payment.userId,
    email: payment.email,
    planId: payment.planId,
    billingCycle: payment.isCampusPass ? 'yearly' : payment.billingCycle,
    isCampusPass: payment.isCampusPass,
    status: 'active',
    amountPaidInr: payment.amountInr,
    currency: 'INR',
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: periodEnd.toISOString(),
    cancelAtPeriodEnd: false,
    providerOrderId: payment.providerOrderId,
    providerPaymentId,
    lastPaymentStatus: 'succeeded',
    promoCodeUsed: payment.promoCode,
    createdAt: store.subscriptions[payment.userId]?.createdAt || now.toISOString(),
    updatedAt: now.toISOString(),
  };

  appendAuditLog(store, {
    actorUid: viaWebhook ? 'webhook' : payment.userId,
    actorEmail: viaWebhook ? 'razorpay-webhook@eduko.ai' : payment.email,
    actorRole: viaWebhook ? 'webhook' : 'user',
    action: 'subscription_activated',
    targetType: 'subscription',
    targetId: payment.userId,
    details: `${invoice.planName} (${invoice.billingCycle}) activated for ₹${payment.amountInr} (${viaWebhook ? 'webhook' : 'verified signature'}). Invoice ${invNum}.`,
  });

  return invoice;
}

export function registerSubscriptionRoutes(app: express.Express) {
  // 1. Public plan catalog (always served from server config)
  app.get('/api/subscriptions/plans', (_req, res) => {
    const store = loadStore();
    res.json({
      plans: Object.values(store.plans),
      featureLabels: FEATURE_LABELS,
      campusPass: {
        priceInr: CAMPUS_PASS_PRICE_INR,
        scholarAnnualPriceInr: SCHOLAR_ANNUAL_PRICE_INR,
        savingsInr: SCHOLAR_ANNUAL_PRICE_INR - CAMPUS_PASS_PRICE_INR,
        monthlyEquivalentInr: SCHOLAR_MONTHLY_EQUIVALENT_INR,
        discountPercent: Math.round(
          ((SCHOLAR_ANNUAL_PRICE_INR - CAMPUS_PASS_PRICE_INR) / SCHOLAR_ANNUAL_PRICE_INR) * 100
        ),
      },
      gateway: {
        provider: 'razorpay',
        stripeConfigured: isStripeConfigured(),
        checkoutConfigured: isRazorpayConfigured(),
        webhookConfigured: isWebhookConfigured(),
      },
    });
  });

  // Strict Founder-only authorization check (never returns private admin data to students)
  app.get('/api/founder/session', requireAdmin, (req: AuthedRequest, res) => {
    res.json({
      authorized: true,
      role: 'founder',
      email: req.firebaseUser!.email,
    });
  });

  // 2. Current user subscription, entitlements, usage, invoices & Campus Pass status
  app.get('/api/subscriptions/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const store = loadStore();
    const subscription = resolveEffectiveSubscription(store, user.uid, user.email);
    const effectivePlanId = getEffectivePlanId(subscription);
    const activePlan = store.plans[effectivePlanId] || DEFAULT_PLANS.access;
    const usage = getUserUsage(store, user.uid);
    const payments = store.payments.filter((p) => p.userId === user.uid).slice(0, 30);
    const invoices = store.invoices.filter((i) => i.userId === user.uid).slice(0, 30);
    const campusApp = store.campusApplications[user.uid]
      ? sanitizeApplicationForUser(store.campusApplications[user.uid])
      : null;

    res.json({
      subscription,
      effectivePlanId,
      limits: activePlan.limits,
      usage: {
        periodKey: usage.periodKey,
        counts: usage.counts,
      },
      campusPass: campusApp,
      payments,
      invoices,
      gateway: {
        checkoutConfigured: isRazorpayConfigured(),
        webhookConfigured: isWebhookConfigured(),
      },
    });
  });

  // 3. Preview promo code calculation server-side
  app.post('/api/subscriptions/validate-promo', requireAuth, (req: AuthedRequest, res) => {
    const { planId, billingCycle, isCampusPass, promoCode } = req.body || {};
    if (!VALID_PLANS.includes(planId)) {
      res.status(400).json({ error: 'Invalid subscription plan.' });
      return;
    }
    const cycle: BillingCycle = billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const store = loadStore();
    const pricing = computeCanonicalPrice(store, planId, cycle, Boolean(isCampusPass), promoCode);
    if (pricing.promoError) {
      res.status(400).json({ error: pricing.promoError });
      return;
    }
    res.json({
      valid: true,
      subtotalInr: pricing.subtotalInr,
      discountInr: pricing.discountInr,
      totalInr: pricing.totalInr,
      code: pricing.appliedPromo?.code || null,
      description: pricing.appliedPromo?.description || null,
      appliedPromo: pricing.appliedPromo
        ? { code: pricing.appliedPromo.code, description: pricing.appliedPromo.description }
        : null,
    });
  });

  // 4. Create server-authoritative Razorpay Order (never accepts client price/discount)
  app.post('/api/subscriptions/checkout', requireAuth, rateLimitSensitive(10, 60_000), async (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const { planId: rawPlanId, billingCycle, isCampusPass, promoCode } = req.body || {};

    if (!isValidPlanId(rawPlanId) || rawPlanId === 'access') {
      res.status(400).json({ error: 'Please select a valid paid subscription plan.' });
      return;
    }
    const planId: SubscriptionTierId = rawPlanId;
    const cycle: BillingCycle = isCampusPass || billingCycle === 'yearly' ? 'yearly' : 'monthly';
    const wantCampusPass = Boolean(isCampusPass);

    const store = loadStore();
    resolveEffectiveSubscription(store, user.uid, user.email);

    if (wantCampusPass) {
      if (planId !== 'scholar') {
        res.status(400).json({ error: 'Eduko Campus Pass applies exclusively to annual Eduko Scholar.' });
        return;
      }
      const campusApp = store.campusApplications[user.uid];
      if (!campusApp || campusApp.status !== 'approved') {
        res.status(403).json({
          error: 'Campus Pass checkout is locked until your student ID and fee receipt are approved.',
        });
        return;
      }
      if (campusApp.expiresAt && new Date(campusApp.expiresAt).getTime() <= Date.now()) {
        res.status(403).json({
          error: 'Your Campus Pass verification has expired. Please re-verify your student documents.',
        });
        return;
      }
    }

    const pricing = computeCanonicalPrice(store, planId, cycle, wantCampusPass, promoCode);
    if (pricing.promoError) {
      res.status(400).json({ error: pricing.promoError });
      return;
    }


    if (req.body?.provider === 'stripe') {
      const stripe = getStripeClient();
      const origin = getCheckoutOrigin();
      if (!stripe || !origin || !isStripeConfigured()) {
        res.status(503).json({ error: 'Stripe checkout is not configured.' });
        return;
      }
      const amount = Math.round(pricing.totalInr * 100);
      if (!Number.isSafeInteger(amount) || amount < 100) {
        res.status(400).json({ error: 'Invalid checkout amount.' });
        return;
      }
      try {
        const id = `pay_${crypto.randomUUID()}`;
        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          customer_email: user.email || undefined,
          line_items: [{
            price_data: {
              currency: 'inr',
              unit_amount: amount,
              product_data: { name: store.plans[planId].name },
            },
            quantity: 1,
          }],
          success_url: `${origin}/?stripe_session={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/?stripe_cancelled=1`,
          client_reference_id: id,
        }, { idempotencyKey: id });
        if (!session.url) throw new Error('Stripe did not return a checkout URL.');
        store.payments.unshift({
          id, userId: user.uid, email: user.email, planId, billingCycle: cycle,
          isCampusPass: wantCampusPass, amountInr: pricing.totalInr,
          discountInr: pricing.discountInr, promoCode: pricing.appliedPromo?.code,
          currency: 'INR', status: 'created', provider: 'stripe',
          providerOrderId: session.id, verifiedByWebhook: false,
          createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
        });
        appendAuditLog(store, {
          actorUid: user.uid, actorEmail: user.email, actorRole: 'user',
          action: 'checkout_session_created', targetType: 'payment', targetId: id,
          details: 'Created Stripe checkout session.',
        });
        saveStore(store);
        res.json({ checkoutUrl: session.url });
      } catch (err) {
        console.error('[Stripe checkout]', err);
        res.status(502).json({ error: 'Unable to create Stripe checkout.' });
      }
      return;
    }

    if (!isRazorpayConfigured()) {
      res.status(503).json({
        error:
          'Payment gateway credentials are not yet configured. Add RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET in Settings > Secrets to enable verified live INR/UPI checkout.',
        code: 'GATEWAY_NOT_CONFIGURED',
        expectedAmountInr: pricing.totalInr,
      });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID!.trim();
    const razorpay = getRazorpayClient();
    if (!razorpay) {
      res.status(503).json({ error: 'Razorpay client could not be initialized.' });
      return;
    }
    const paymentId = `pay_${crypto.randomUUID()}`;
    const amountPaise = Math.round(pricing.totalInr * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      res.status(400).json({ error: 'Minimum order amount is 100 paise (₹1.00).' });
      return;
    }

    try {
      const rzpData = await razorpay.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: paymentId.slice(0, 40),
        notes: {
          eduko_user_id: user.uid,
          eduko_plan_id: planId,
          eduko_cycle: cycle,
          eduko_campus_pass: wantCampusPass ? 'true' : 'false',
          eduko_payment_id: paymentId,
        },
      });
      if (!rzpData?.id) {
        res.status(500).json({ error: 'Failed to create payment order with Razorpay.' });
        return;
      }

      const record: PaymentRecord = {
        id: paymentId,
        userId: user.uid,
        email: user.email,
        planId,
        billingCycle: cycle,
        isCampusPass: wantCampusPass,
        amountInr: pricing.totalInr,
        discountInr: pricing.discountInr,
        promoCode: pricing.appliedPromo?.code,
        currency: 'INR',
        status: 'created',
        provider: 'razorpay',
        providerOrderId: String(rzpData.id),
        verifiedByWebhook: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.payments.unshift(record);
      appendAuditLog(store, {
        actorUid: user.uid,
        actorEmail: user.email,
        actorRole: 'user',
        action: 'checkout_order_created',
        targetType: 'payment',
        targetId: record.id,
        details: `Created order ${record.providerOrderId} for ${planId} (${cycle}${wantCampusPass ? ', Campus Pass' : ''}) ₹${pricing.totalInr}.`,
      });
      saveStore(store);

      res.json({
        keyId,
        orderId: record.providerOrderId,
        paymentId: record.id,
        amountPaise,
        amountInr: pricing.totalInr,
        discountInr: pricing.discountInr,
        currency: 'INR',
        planName: wantCampusPass
          ? `${store.plans[planId].name} (Campus Pass)`
          : store.plans[planId].name,
      });
    } catch (err) {
      sendRazorpayError(res, err, 'Unable to reach Razorpay order API right now.');
    }
  });

  // Standard Razorpay Checkout endpoint: POST /api/create-order
  app.post('/api/create-order', requireAuth, async (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const { amount, currency = 'INR', receipt } = req.body || {};
    const amountPaise = Math.round(Number(amount));
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      res.status(400).json({ error: 'Amount must be at least 100 paise (₹1.00).' });
      return;
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) {
      res.status(503).json({
        error: 'Razorpay credentials are not configured on the server.',
      });
      return;
    }

    const cleanCurrency = String(currency || 'INR').trim().toUpperCase().slice(0, 3) || 'INR';
    const cleanReceipt = String(receipt || `rcpt_${crypto.randomUUID()}`).trim().slice(0, 40);

    try {
      const order = await razorpay.orders.create({
        amount: amountPaise,
        currency: cleanCurrency,
        receipt: cleanReceipt,
        notes: { eduko_user_id: user.uid },
      });
      res.json({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
      });
    } catch (err) {
      sendRazorpayError(res, err, 'Failed to create Razorpay order.');
    }
  });


  async function completeStripeSession(session: Stripe.Checkout.Session, webhook: boolean) {
    const store = loadStore();
    const payment = store.payments.find(p => p.provider === 'stripe' && p.providerOrderId === session.id);
    if (!payment || session.client_reference_id !== payment.id) return null;
    if (session.payment_status !== 'paid' || session.currency !== 'inr' ||
        session.amount_total !== Math.round(payment.amountInr * 100)) return null;
    if (payment.status === 'succeeded') {
      return { subscription: store.subscriptions[payment.userId], invoice: store.invoices.find(i => i.invoiceNumber === payment.invoiceNumber) };
    }
    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
    if (!paymentIntent) return null;
    const invoice = activatePaidSubscription(store, payment, paymentIntent, webhook, payment.email.split('@')[0]);
    saveStore(store);
    return { subscription: store.subscriptions[payment.userId], invoice };
  }

  app.post('/api/payments/stripe/webhook', async (req: AuthedRequest, res) => {
    const stripe = getStripeClient();
    const secret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
    const signature = req.get('stripe-signature');
    if (!stripe || !secret) { res.status(503).json({ error: 'Stripe webhook is not configured.' }); return; }
    if (!signature || !req.rawBody) { res.status(400).json({ error: 'Missing webhook signature.' }); return; }
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, signature, secret);
    } catch {
      res.status(400).json({ error: 'Invalid webhook signature.' }); return;
    }
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      try {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.payment_status === 'paid' && !(await completeStripeSession(session, true))) {
          res.status(503).json({ error: 'Payment record not available for verification.' }); return;
        }
      } catch (err) {
        console.error('[Stripe webhook]', err);
        res.status(500).json({ error: 'Unable to process webhook.' }); return;
      }
    }
    res.json({ received: true });
  });

  app.post('/api/subscriptions/stripe/verify', requireAuth, async (req: AuthedRequest, res) => {
    const stripe = getStripeClient();
    const sessionId = req.body?.sessionId;
    if (!stripe) { res.status(503).json({ error: 'Stripe is not configured.' }); return; }
    if (typeof sessionId !== 'string' || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
      res.status(400).json({ error: 'Invalid checkout session.' }); return;
    }
    const payment = loadStore().payments.find(p => p.provider === 'stripe' && p.providerOrderId === sessionId && p.userId === req.firebaseUser!.uid);
    if (!payment) { res.status(404).json({ error: 'Checkout session not found.' }); return; }
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      const result = await completeStripeSession(session, false);
      if (!result) { res.status(409).json({ error: 'Payment is not yet confirmed.' }); return; }
      res.json({ success: true, message: 'Payment verified. Your subscription is active.', ...result });
    } catch (err) {
      console.error('[Stripe verification]', err);
      res.status(502).json({ error: 'Unable to verify Stripe payment.' });
    }
  });

  // 5. Server-side payment signature verification (shared handler for both routes)
  const handleVerifyPayment = async (req: AuthedRequest, res: Response) => {
    const user = req.firebaseUser!;
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400).json({ error: 'Missing payment verification signature fields.' });
      return;
    }

    const isMatch = verifyRazorpaySignature(
      String(razorpay_order_id),
      String(razorpay_payment_id),
      String(razorpay_signature)
    );
    if (isMatch === null) {
      res.status(503).json({ error: 'Server payment secret is not configured.' });
      return;
    }
    if (!isMatch) {
      res.status(400).json({
        error: 'Payment signature verification failed. Payment was not marked as paid.',
      });
      return;
    }

    const store = loadStore();
    const payment = store.payments.find(
      (p) => p.provider === 'razorpay' && p.providerOrderId === String(razorpay_order_id) && p.userId === user.uid
    );
    if (!payment) {
      if (req.path === '/api/verify-payment') {
        res.json({
          success: true,
          verified: true,
          order_id: String(razorpay_order_id),
          payment_id: String(razorpay_payment_id),
        });
        return;
      }
      res.status(404).json({ error: 'Matching server payment order not found.' });
      return;
    }

    if (payment.status === 'succeeded') {
      res.json({
        success: true,
        verified: true,
        message: 'Subscription already verified and active.',
        subscription: store.subscriptions[user.uid],
        invoiceNumber: payment.invoiceNumber,
      });
      return;
    }

    const razorpay = getRazorpayClient();
    if (!razorpay) { res.status(503).json({ error: 'Razorpay is not configured.' }); return; }
    try {
      const captured = await razorpay.payments.fetch(String(razorpay_payment_id));
      if (captured.status !== 'captured' || captured.order_id !== String(razorpay_order_id) ||
          Number(captured.amount) !== Math.round(payment.amountInr * 100) || captured.currency !== 'INR') {
        res.status(409).json({ error: 'Payment has not been captured for the expected amount.' }); return;
      }
    } catch (err) {
      console.error('[Razorpay capture verification]', err);
      res.status(502).json({ error: 'Unable to confirm payment capture.' }); return;
    }
    // A webhook may have completed the payment while the gateway request was in flight.
    if (String(payment.status) === 'succeeded') {
      res.json({ success: true, verified: true, message: 'Subscription already verified and active.', subscription: store.subscriptions[user.uid] });
      return;
    }

    const invoice = activatePaidSubscription(
      store,
      payment,
      String(razorpay_payment_id),
      false,
      user.name || user.email.split('@')[0]
    );
    saveStore(store);

    res.json({
      success: true,
      verified: true,
      message: `Payment verified. ${invoice.planName} is now active!`,
      subscription: store.subscriptions[user.uid],
      invoice,
    });
  };

  app.post('/api/subscriptions/verify-payment', requireAuth, handleVerifyPayment);
  app.post('/api/verify-payment', requireAuth, handleVerifyPayment);

  // 6. Verified Razorpay Webhook endpoint (raw body HMAC-SHA256)
  app.post('/api/payments/webhook', (req: AuthedRequest, res) => {
    const webhookSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
    const signature = String(req.headers['x-razorpay-signature'] || '');
    if (!webhookSecret) {
      res.status(503).json({ error: 'Webhook secret not configured.' });
      return;
    }
    if (!signature || !req.rawBody) {
      res.status(400).json({ error: 'Missing webhook signature or payload.' });
      return;
    }
    const expected = crypto.createHmac('sha256', webhookSecret).update(req.rawBody).digest('hex');
    if (!safeTimingEqualHex(expected, signature)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const event = req.body as any;
    const eventType = String(event?.event || '');
    const paymentEntity = event?.payload?.payment?.entity;
    const orderId = String(paymentEntity?.order_id || event?.payload?.order?.entity?.id || '');
    const paymentId = String(paymentEntity?.id || '');
    const eventId = String(
      req.headers['x-razorpay-event-id'] ||
        `${eventType}:${orderId}:${paymentId}:${event?.created_at || ''}`
    );

    const store = loadStore();
    if (!Array.isArray(store.webhookEvents)) store.webhookEvents = [];
    if (eventId && store.webhookEvents.includes(eventId)) {
      res.json({ received: true, duplicate: true });
      return;
    }

    const payment = orderId ? store.payments.find((p) => p.provider === 'razorpay' && p.providerOrderId === orderId) : undefined;

    if (payment) {
      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        const expectedPaise = Math.round(payment.amountInr * 100);
        const reportedAmount = Number(paymentEntity?.amount);
        if (!paymentId || !Number.isFinite(reportedAmount) || reportedAmount !== expectedPaise || paymentEntity?.currency !== 'INR') {
          appendAuditLog(store, {
            actorUid: 'webhook',
            actorEmail: 'razorpay-webhook@eduko.ai',
            actorRole: 'webhook',
            action: 'webhook_amount_mismatch',
            targetType: 'payment',
            targetId: payment.id,
            details: `Rejected capture for order ${orderId}: expected ${expectedPaise} paise, got ${reportedAmount}.`,
          });
          store.webhookEvents.unshift(eventId);
          store.webhookEvents = store.webhookEvents.slice(0, 1000);
          saveStore(store);
          res.status(400).json({ error: 'Payment amount mismatch.' });
          return;
        }
        if (paymentEntity?.method) {
          payment.paymentMethod = String(paymentEntity.method);
        }
        if (payment.status !== 'succeeded') {
          activatePaidSubscription(store, payment, paymentId, true, payment.email.split('@')[0]);
        }
      } else if (eventType === 'payment.failed' && payment.status !== 'succeeded') {
        payment.status = 'failed';
        payment.failureReason = String(paymentEntity?.error_description || 'Payment failed at gateway.');
        payment.updatedAt = new Date().toISOString();
        const sub = store.subscriptions[payment.userId];
        if (sub) {
          sub.lastPaymentStatus = 'failed';
          sub.lastPaymentError = payment.failureReason;
          sub.status = sub.planId === 'access' ? 'active' : 'payment_failed';
          sub.updatedAt = new Date().toISOString();
        }
        appendAuditLog(store, {
          actorUid: 'webhook',
          actorEmail: 'razorpay-webhook@eduko.ai',
          actorRole: 'webhook',
          action: 'payment_failed',
          targetType: 'payment',
          targetId: payment.id,
          details: `Order ${orderId} failed: ${payment.failureReason}`,
        });
      } else if (eventType === 'refund.processed' || eventType === 'payment.refunded') {
        payment.status = 'refunded';
        payment.updatedAt = new Date().toISOString();
        const sub = store.subscriptions[payment.userId];
        if (sub && (!paymentId || sub.providerPaymentId === paymentId)) {
          sub.status = 'cancelled';
          sub.planId = 'access';
          sub.updatedAt = new Date().toISOString();
        }
        appendAuditLog(store, {
          actorUid: 'webhook',
          actorEmail: 'razorpay-webhook@eduko.ai',
          actorRole: 'webhook',
          action: 'payment_refunded',
          targetType: 'payment',
          targetId: payment.id,
          details: `Order ${orderId} refunded; subscription returned to Eduko Access.`,
        });
      } else if (eventType === 'subscription.cancelled' || eventType === 'subscription.halted') {
        const sub = store.subscriptions[payment.userId];
        if (sub) {
          sub.status = eventType === 'subscription.halted' ? 'grace_period' : 'cancelled';
          sub.cancelAtPeriodEnd = true;
          sub.updatedAt = new Date().toISOString();
        }
        appendAuditLog(store, {
          actorUid: 'webhook',
          actorEmail: 'razorpay-webhook@eduko.ai',
          actorRole: 'webhook',
          action: eventType,
          targetType: 'subscription',
          targetId: payment.userId,
          details: `Gateway event ${eventType} processed for order ${orderId}.`,
        });
      }
    }

    if (eventId) {
      store.webhookEvents.unshift(eventId);
      if (store.webhookEvents.length > 1000) {
        store.webhookEvents = store.webhookEvents.slice(0, 1000);
      }
    }
    saveStore(store);

    res.json({ received: true });
  });

  // 7. Cancel / resume / downgrade subscription
  app.post('/api/subscriptions/cancel', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const immediate = Boolean(req.body?.immediate);
    const store = loadStore();
    const sub = store.subscriptions[user.uid];
    if (!sub || sub.planId === 'access') {
      res.status(400).json({ error: 'You are currently on the free Eduko Access plan.' });
      return;
    }

    const nowIso = new Date().toISOString();
    if (immediate) {
      sub.planId = 'access';
      sub.status = 'cancelled';
      sub.cancelAtPeriodEnd = false;
      sub.currentPeriodEnd = null;
    } else {
      sub.cancelAtPeriodEnd = true;
    }
    sub.updatedAt = nowIso;

    appendAuditLog(store, {
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: 'user',
      action: immediate ? 'subscription_downgraded_immediate' : 'subscription_cancel_scheduled',
      targetType: 'subscription',
      targetId: user.uid,
      details: immediate
        ? 'Downgraded immediately to Eduko Access.'
        : `Scheduled cancellation at period end (${sub.currentPeriodEnd || 'current period'}).`,
    });
    saveStore(store);

    res.json({ subscription: sub });
  });

  app.post('/api/subscriptions/resume', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const store = loadStore();
    const sub = store.subscriptions[user.uid];
    if (!sub || !sub.cancelAtPeriodEnd) {
      res.status(400).json({ error: 'No pending cancellation found to resume.' });
      return;
    }
    sub.cancelAtPeriodEnd = false;
    sub.updatedAt = new Date().toISOString();
    appendAuditLog(store, {
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: 'user',
      action: 'subscription_resumed',
      targetType: 'subscription',
      targetId: user.uid,
      details: 'Cancelled scheduled downgrade; subscription remains active.',
    });
    saveStore(store);
    res.json({ subscription: sub });
  });

  // 8. Fetch authorized invoice details
  app.get('/api/subscriptions/invoices/:invoiceNumber', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const store = loadStore();
    const inv = store.invoices.find((i) => i.invoiceNumber === req.params.invoiceNumber);
    if (!inv) {
      res.status(404).json({ error: 'Invoice not found.' });
      return;
    }
    if (inv.userId !== user.uid && !isVerifiedAdmin(user)) {
      res.status(403).json({ error: 'Not authorized to view this invoice.' });
      return;
    }
    res.json({ invoice: inv });
  });

  // 9. Campus Pass Portal: Submit student verification (private vault + magic byte + SHA-256 duplicate check)
  app.post('/api/campus-pass/apply', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const { fullName, email, collegeName, studentIdBase64, feeReceiptBase64 } = req.body || {};

    const cleanName = String(fullName || '').trim().slice(0, 120);
    const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 254);
    const cleanCollege = String(collegeName || '').trim().slice(0, 200);

    if (cleanName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name as shown on your student ID.' });
      return;
    }
    if (!cleanEmail || cleanEmail !== user.email.toLowerCase()) {
      res.status(400).json({
        error: 'The verification email must match your registered signed-in Eduko account email.',
      });
      return;
    }
    if (cleanCollege.length < 3) {
      res.status(400).json({ error: 'Please enter your full college or university name.' });
      return;
    }
    if (!studentIdBase64 || typeof studentIdBase64 !== 'string') {
      res.status(400).json({ error: 'Valid student ID document is required.' });
      return;
    }
    if (!feeReceiptBase64 || typeof feeReceiptBase64 !== 'string') {
      res.status(400).json({ error: 'Latest college fee receipt document is required.' });
      return;
    }

    const store = loadStore();
    const existing = store.campusApplications[user.uid];
    if (existing && existing.status === 'approved') {
      const notExpired = !existing.expiresAt || new Date(existing.expiresAt).getTime() > Date.now();
      if (notExpired) {
        res.status(400).json({ error: 'Your Campus Pass verification is already approved.' });
        return;
      }
    }

    let studentIdDoc;
    let feeReceiptDoc;
    try {
      studentIdDoc = writePrivateDocument(studentIdBase64, 'student_id');
      feeReceiptDoc = writePrivateDocument(feeReceiptBase64, 'fee_receipt');
    } catch (err: any) {
      res.status(400).json({ error: err?.message || 'Document validation failed.' });
      return;
    }

    // Duplicate detection via SHA-256 content hashes across all other applicants
    const duplicateFlags: string[] = [];
    if (studentIdDoc.sha256 === feeReceiptDoc.sha256) {
      duplicateFlags.push('Identical file uploaded for both Student ID and Fee Receipt.');
    }
    for (const [otherUid, otherApp] of Object.entries(store.campusApplications)) {
      if (otherUid === user.uid) continue;
      const otherHashes = [otherApp.studentIdDoc?.sha256, otherApp.feeReceiptDoc?.sha256].filter(Boolean);
      if (otherHashes.includes(studentIdDoc.sha256)) {
        duplicateFlags.push(`Student ID hash matches another application (${otherApp.id}).`);
      }
      if (otherHashes.includes(feeReceiptDoc.sha256)) {
        duplicateFlags.push(`Fee receipt hash matches another application (${otherApp.id}).`);
      }
    }

    // Remove previous private doc files if resubmitting
    if (existing?.studentIdDoc) deletePrivateDocumentFile(existing.studentIdDoc);
    if (existing?.feeReceiptDoc) deletePrivateDocumentFile(existing.feeReceiptDoc);

    const nowIso = new Date().toISOString();
    const application = {
      id: existing?.id || `cp_${crypto.randomUUID()}`,
      userId: user.uid,
      fullName: cleanName,
      email: cleanEmail,
      collegeName: cleanCollege,
      status: 'pending_review' as CampusPassStatus,
      studentIdDoc,
      feeReceiptDoc,
      duplicateFlags,
      reviewerNote: undefined,
      reviewedBy: undefined,
      reviewedAt: undefined,
      expiresAt: undefined,
      purgeAfter: undefined,
      documentsPurgedAt: undefined,
      submittedAt: nowIso,
      updatedAt: nowIso,
    };

    store.campusApplications[user.uid] = application;
    appendAuditLog(store, {
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: 'user',
      action: existing ? 'campus_pass_resubmitted' : 'campus_pass_submitted',
      targetType: 'campus_pass',
      targetId: application.id,
      details: `Submitted verification for ${cleanCollege}${duplicateFlags.length ? ` (${duplicateFlags.length} duplicate flag(s))` : ''}.`,
    });
    saveStore(store);

    res.status(201).json({ application: sanitizeApplicationForUser(application) });
  });

  app.get('/api/campus-pass/me', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const store = loadStore();
    resolveEffectiveSubscription(store, user.uid, user.email);
    const appRec = store.campusApplications[user.uid];
    res.json({ application: appRec ? sanitizeApplicationForUser(appRec) : null });
  });

  // Authorized private document download/preview (NEVER public!)
  app.get('/api/campus-pass/documents/:docId', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const docId = String(req.params.docId || '');
    const store = loadStore();

    let foundApp = null;
    let foundMeta = null;
    for (const appRec of Object.values(store.campusApplications)) {
      if (appRec.studentIdDoc?.docId === docId) {
        foundApp = appRec;
        foundMeta = appRec.studentIdDoc;
        break;
      }
      if (appRec.feeReceiptDoc?.docId === docId) {
        foundApp = appRec;
        foundMeta = appRec.feeReceiptDoc;
        break;
      }
    }

    if (!foundApp || !foundMeta) {
      res.status(404).json({ error: 'Verification document not found.' });
      return;
    }

    const admin = isVerifiedAdmin(user);
    if (foundApp.userId !== user.uid && !admin) {
      res.status(403).json({ error: 'Unauthorized access to private verification document.' });
      return;
    }

    const buf = readPrivateDocument(foundMeta);
    if (!buf) {
      res.status(410).json({ error: 'Document has been deleted per retention policy.' });
      return;
    }

    appendAuditLog(store, {
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: admin ? 'admin' : 'user',
      action: 'document_viewed',
      targetType: 'document',
      targetId: docId,
      details: `${admin ? 'Admin' : 'Owner'} accessed ${foundMeta.kind} for application ${foundApp.id}.`,
    });
    saveStore(store);

    res.setHeader('Content-Type', foundMeta.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${foundMeta.kind}.${foundMeta.originalExt}"`
    );
    res.send(buf);
  });

  // Delete private verification documents (owner or admin)
  app.delete('/api/campus-pass/applications/:appId/documents', requireAuth, (req: AuthedRequest, res) => {
    const user = req.firebaseUser!;
    const appId = String(req.params.appId || '');
    const store = loadStore();
    const appRec = Object.values(store.campusApplications).find((a) => a.id === appId);
    if (!appRec) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const admin = isVerifiedAdmin(user);
    if (appRec.userId !== user.uid && !admin) {
      res.status(403).json({ error: 'Not authorized to purge documents for this application.' });
      return;
    }

    const d1 = deletePrivateDocumentFile(appRec.studentIdDoc);
    const d2 = deletePrivateDocumentFile(appRec.feeReceiptDoc);
    const nowIso = new Date().toISOString();
    appRec.documentsPurgedAt = nowIso;
    appRec.updatedAt = nowIso;

    appendAuditLog(store, {
      actorUid: user.uid,
      actorEmail: user.email,
      actorRole: admin ? 'admin' : 'user',
      action: 'documents_purged',
      targetType: 'document',
      targetId: appRec.id,
      details: `Deleted ${Number(d1) + Number(d2)} private document file(s) permanently.`,
    });
    saveStore(store);

    res.json({ application: sanitizeApplicationForUser(appRec) });
  });

  // =========================================================================
  // ADMIN SUBSCRIPTION, VERIFICATION & CAMPAIGN CONSOLE (Verified Admin ONLY)
  // =========================================================================
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = loadStore();
    const subs = Object.values(store.subscriptions);
    let activeCount = 0;
    let focusCount = 0;
    let scholarCount = 0;
    let campusPassCount = 0;
    let mrrInr = 0;

    for (const s of subs) {
      if (s.status === 'active' && s.planId !== 'access') {
        activeCount += 1;
        if (s.planId === 'focus') focusCount += 1;
        if (s.planId === 'scholar') scholarCount += 1;
        if (s.isCampusPass) campusPassCount += 1;
        mrrInr += s.billingCycle === 'yearly' ? Math.round(s.amountPaidInr / 12) : s.amountPaidInr;
      }
    }

    const pendingCampusPass = Object.values(store.campusApplications).filter(
      (a) => a.status === 'pending_review' || a.status === 'additional_info_required'
    ).length;
    const failedPayments = store.payments.filter((p) => p.status === 'failed').length;
    const totalRevenueInr = store.payments
      .filter((p) => p.status === 'succeeded')
      .reduce((acc, p) => acc + p.amountInr, 0);

    res.json({
      metrics: {
        activeSubscriptions: activeCount,
        focusSubscribers: focusCount,
        scholarSubscribers: scholarCount,
        campusPassSubscribers: campusPassCount,
        mrrInr,
        arrInr: mrrInr * 12,
        totalRevenueInr,
        pendingCampusPass,
        failedPayments,
        activeCampaigns: store.campaigns.filter((c) => c.active).length,
      },
      gateway: {
        checkoutConfigured: isRazorpayConfigured(),
        webhookConfigured: isWebhookConfigured(),
      },
    });
  });

  app.get('/api/admin/campus-pass', requireAdmin, (req, res) => {
    const statusFilter = String(req.query.status || 'all');
    const store = loadStore();
    let list = Object.values(store.campusApplications);
    if (statusFilter !== 'all') {
      list = list.filter((a) => a.status === statusFilter);
    }
    list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json({
      applications: list.map((a) => ({
        ...sanitizeApplicationForUser(a),
        reviewedBy: a.reviewedBy,
      })),
    });
  });

  app.post('/api/admin/campus-pass/:userId/review', requireAdmin, (req: AuthedRequest, res) => {
    const admin = req.firebaseUser!;
    const targetUid = String(req.params.userId || '');
    const { decision, reviewerNote, expiryDays } = req.body || {};

    const allowed: CampusPassStatus[] = [
      'approved',
      'rejected',
      'additional_info_required',
      'expired',
    ];
    if (!allowed.includes(decision)) {
      res.status(400).json({ error: 'Invalid verification decision.' });
      return;
    }

    const store = loadStore();
    const appRec = store.campusApplications[targetUid];
    if (!appRec) {
      res.status(404).json({ error: 'Campus Pass application not found.' });
      return;
    }

    const now = new Date();
    appRec.status = decision;
    appRec.reviewerNote = String(reviewerNote || '').trim().slice(0, 600) || undefined;
    appRec.reviewedBy = admin.email;
    appRec.reviewedAt = now.toISOString();
    appRec.updatedAt = now.toISOString();

    if (decision === 'approved') {
      const days = Math.max(30, Math.min(400, Number(expiryDays) || 365));
      appRec.expiresAt = new Date(now.getTime() + days * 86400_000).toISOString();
      // Document retention policy: purge 90 days after verification decision
      appRec.purgeAfter = new Date(now.getTime() + 90 * 86400_000).toISOString();
    } else if (decision === 'rejected' || decision === 'expired') {
      appRec.expiresAt = undefined;
      appRec.purgeAfter = new Date(now.getTime() + 30 * 86400_000).toISOString();
    }

    appendAuditLog(store, {
      actorUid: admin.uid,
      actorEmail: admin.email,
      actorRole: 'admin',
      action: `campus_pass_${decision}`,
      targetType: 'campus_pass',
      targetId: appRec.id,
      details: `Marked ${appRec.email} (${appRec.collegeName}) as ${decision}.${appRec.reviewerNote ? ` Note: ${appRec.reviewerNote}` : ''}`,
    });
    saveStore(store);

    res.json({ application: sanitizeApplicationForUser(appRec) });
  });

  app.put('/api/admin/plans/:planId', requireAdmin, (req: AuthedRequest, res) => {
    const admin = req.firebaseUser!;
    const planId = String(req.params.planId || '') as SubscriptionTierId;
    if (!VALID_PLANS.includes(planId)) {
      res.status(400).json({ error: 'Invalid plan ID.' });
      return;
    }

    const { tagline, monthlyPriceInr, yearlyPriceInr, features, limits, active } = req.body || {};
    const store = loadStore();
    const plan = store.plans[planId];

    if (typeof tagline === 'string') plan.tagline = tagline.trim().slice(0, 180);
    if (planId !== 'access') {
      if (typeof monthlyPriceInr === 'number' && monthlyPriceInr >= 0) {
        plan.monthlyPriceInr = Math.round(monthlyPriceInr);
      }
      if (typeof yearlyPriceInr === 'number' && yearlyPriceInr >= 0) {
        plan.yearlyPriceInr = Math.round(yearlyPriceInr);
      }
    }
    if (Array.isArray(features)) {
      plan.features = features.map((f) => String(f).trim()).filter(Boolean).slice(0, 12);
    }
    if (limits && typeof limits === 'object') {
      for (const fk of VALID_FEATURES) {
        if (typeof limits[fk] === 'number' && Number.isFinite(limits[fk]) && limits[fk] >= 0) {
          plan.limits[fk] = Math.round(limits[fk]);
        }
      }
    }
    if (typeof active === 'boolean' && planId !== 'access') {
      plan.active = active;
    }

    appendAuditLog(store, {
      actorUid: admin.uid,
      actorEmail: admin.email,
      actorRole: 'admin',
      action: 'plan_limits_updated',
      targetType: 'plan',
      targetId: planId,
      details: `Updated pricing/usage limits for ${plan.name}.`,
    });
    saveStore(store);

    res.json({ plan });
  });

  app.get('/api/admin/subscriptions', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({
      subscriptions: Object.values(store.subscriptions),
      payments: store.payments.slice(0, 100),
      invoices: store.invoices.slice(0, 100),
    });
  });

  app.post('/api/admin/subscriptions/:userId/override', requireAdmin, (req: AuthedRequest, res) => {
    const admin = req.firebaseUser!;
    const targetUid = String(req.params.userId || '');
    const { planId, status, durationDays, email, isCampusPass } = req.body || {};

    if (!VALID_PLANS.includes(planId)) {
      res.status(400).json({ error: 'Invalid planId.' });
      return;
    }
    const allowedStatuses: SubscriptionStatus[] = [
      'active',
      'trialing',
      'past_due',
      'cancelled',
      'expired',
    ];
    const nextStatus: SubscriptionStatus = allowedStatuses.includes(status) ? status : 'active';
    const now = new Date();
    const days = Math.max(1, Math.min(400, Number(durationDays) || 30));

    const store = loadStore();
    store.subscriptions[targetUid] = {
      userId: targetUid,
      email: String(email || store.subscriptions[targetUid]?.email || ''),
      planId,
      billingCycle: days >= 300 ? 'yearly' : 'monthly',
      isCampusPass: Boolean(isCampusPass),
      status: nextStatus,
      amountPaidInr: store.subscriptions[targetUid]?.amountPaidInr || 0,
      currency: 'INR',
      currentPeriodStart: now.toISOString(),
      currentPeriodEnd:
        planId === 'access' ? null : new Date(now.getTime() + days * 86400_000).toISOString(),
      cancelAtPeriodEnd: false,
      createdAt: store.subscriptions[targetUid]?.createdAt || now.toISOString(),
      updatedAt: now.toISOString(),
    };

    appendAuditLog(store, {
      actorUid: admin.uid,
      actorEmail: admin.email,
      actorRole: 'admin',
      action: 'admin_subscription_override',
      targetType: 'subscription',
      targetId: targetUid,
      details: `Set ${targetUid} to ${planId} (${nextStatus}, ${days}d).`,
    });
    saveStore(store);

    res.json({ subscription: store.subscriptions[targetUid] });
  });

  // Promo Campaigns CRUD
  app.get('/api/admin/campaigns', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ campaigns: store.campaigns });
  });

  app.post('/api/admin/campaigns', requireAdmin, (req: AuthedRequest, res) => {
    const admin = req.firebaseUser!;
    const { code, description, discountType, discountValue, applicablePlans, maxRedemptions, expiresAt } =
      req.body || {};

    const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (cleanCode.length < 3 || cleanCode.length > 24) {
      res.status(400).json({ error: 'Promo code must be 3–24 alphanumeric characters.' });
      return;
    }

    const store = loadStore();
    if (store.campaigns.some((c) => c.code === cleanCode)) {
      res.status(409).json({ error: `Promo code ${cleanCode} already exists.` });
      return;
    }

    const nowIso = new Date().toISOString();
    const camp: PromoCampaign = {
      id: `cmp_${crypto.randomUUID()}`,
      code: cleanCode,
      description: String(description || '').trim().slice(0, 160) || 'Special Eduko offer',
      discountType: discountType === 'fixed' ? 'fixed' : 'percent',
      discountValue: Math.max(1, Math.min(discountType === 'fixed' ? 2000 : 90, Number(discountValue) || 10)),
      applicablePlans: Array.isArray(applicablePlans)
        ? applicablePlans.filter((p) => p === 'focus' || p === 'scholar')
        : ['focus', 'scholar'],
      maxRedemptions: Math.max(0, Number(maxRedemptions) || 0),
      usedCount: 0,
      expiresAt: expiresAt ? String(expiresAt) : new Date(Date.now() + 90 * 86400_000).toISOString(),
      active: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.campaigns.unshift(camp);
    appendAuditLog(store, {
      actorUid: admin.uid,
      actorEmail: admin.email,
      actorRole: 'admin',
      action: 'campaign_created',
      targetType: 'campaign',
      targetId: camp.id,
      details: `Created campaign ${camp.code} (${camp.discountType === 'percent' ? `${camp.discountValue}%` : `₹${camp.discountValue}`} off).`,
    });
    saveStore(store);

    res.status(201).json({ campaign: camp });
  });

  app.patch('/api/admin/campaigns/:id', requireAdmin, (req: AuthedRequest, res) => {
    const admin = req.firebaseUser!;
    const store = loadStore();
    const camp = store.campaigns.find((c) => c.id === req.params.id);
    if (!camp) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    if (typeof req.body?.active === 'boolean') camp.active = req.body.active;
    if (typeof req.body?.description === 'string') {
      camp.description = req.body.description.trim().slice(0, 160);
    }
    camp.updatedAt = new Date().toISOString();
    appendAuditLog(store, {
      actorUid: admin.uid,
      actorEmail: admin.email,
      actorRole: 'admin',
      action: 'campaign_updated',
      targetType: 'campaign',
      targetId: camp.id,
      details: `${camp.code} set ${camp.active ? 'active' : 'paused'}.`,
    });
    saveStore(store);
    res.json({ campaign: camp });
  });

  app.delete('/api/admin/campaigns/:id', requireAdmin, (req: AuthedRequest, res) => {
    const admin = req.firebaseUser!;
    const store = loadStore();
    const idx = store.campaigns.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    const [removed] = store.campaigns.splice(idx, 1);
    appendAuditLog(store, {
      actorUid: admin.uid,
      actorEmail: admin.email,
      actorRole: 'admin',
      action: 'campaign_deleted',
      targetType: 'campaign',
      targetId: removed.id,
      details: `Deleted campaign ${removed.code}.`,
    });
    saveStore(store);
    res.json({ deleted: true });
  });

  app.get('/api/admin/audit-logs', requireAdmin, (_req, res) => {
    const store = loadStore();
    res.json({ logs: store.auditLogs.slice(0, 200) });
  });
}
