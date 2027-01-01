import { BillingCycle, InvoiceRecord, SubscriptionTierId, User, UserSubscriptionRecord } from '../types';
import { createCheckoutOrder, verifyServerPayment } from './subscriptionService';

export interface PaymentOptions {
  planId: SubscriptionTierId;
  billingCycle: BillingCycle;
  isCampusPass?: boolean;
  promoCode?: string;
  user: User | null;
  provider?: 'razorpay' | 'stripe';
}

export interface PaymentResult {
  success: boolean;
  message: string;
  transactionId?: string;
  subscription?: UserSubscriptionRecord;
  invoice?: InvoiceRecord;
}

const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

function ensureRazorpayLoaded(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  // @ts-ignore
  if (typeof window.Razorpay !== 'undefined') return Promise.resolve(true);

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_URL}"]`
    );
    const script = existing || document.createElement('script');

    const timer = window.setTimeout(() => {
      // @ts-ignore
      finish(typeof window.Razorpay !== 'undefined');
    }, 10_000);

    script.addEventListener('load', () => {
      window.clearTimeout(timer);
      // @ts-ignore
      finish(typeof window.Razorpay !== 'undefined');
    });
    script.addEventListener('error', () => {
      window.clearTimeout(timer);
      finish(false);
    });

    if (!existing) {
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

/**
 * Initiates a server-authoritative Razorpay checkout order.
 * Paid subscriptions are NEVER activated from the frontend callback alone —
 * Razorpay's order_id, payment_id, and HMAC-SHA256 signature must be verified
 * by the backend (alongside verified webhooks).
 */
export const initiatePayment = async (options: PaymentOptions): Promise<PaymentResult> => {
  if (!options.user || options.user.id === 'guest') {
    return {
      success: false,
      message: 'Please sign in with your Eduko account to subscribe.',
    };
  }

  if (options.provider === 'stripe') {
    try {
      const order = await createCheckoutOrder({
        planId: options.planId, billingCycle: options.billingCycle,
        isCampusPass: options.isCampusPass, promoCode: options.promoCode, provider: 'stripe',
      });
      if (!order.checkoutUrl) throw new Error('Stripe did not return a checkout URL.');
      window.location.assign(order.checkoutUrl);
      return { success: false, message: 'Opening secure Stripe checkout.' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Unable to start Stripe checkout.' };
    }
  }

  const loaded = await ensureRazorpayLoaded();
  if (!loaded) {
    return {
      success: false,
      message: 'Payment gateway script could not load. Please check your connection and try again.',
    };
  }

  let order;
  try {
    order = await createCheckoutOrder({
      planId: options.planId,
      billingCycle: options.billingCycle,
      isCampusPass: options.isCampusPass,
      promoCode: options.promoCode,
    });
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Unable to start secure checkout right now.',
    };
  }

  return new Promise((resolve) => {
    const rzpOptions = {
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amountPaise,
      currency: order.currency,
      name: 'eduko.ai',
      description: `${order.planName} (${options.billingCycle === 'yearly' ? 'Annual' : 'Monthly'})`,
      prefill: {
        name: options.user?.name || '',
        email: options.user?.email || '',
      },
      notes: {
        plan: options.planId,
        cycle: options.billingCycle,
        campus_pass: options.isCampusPass ? 'yes' : 'no',
      },
      theme: {
        color: '#00d1ff',
        backdrop_color: '#04070e',
      },
      handler: async function (response: any) {
        try {
          const verified = await verifyServerPayment({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          resolve({
            success: verified.success,
            message: verified.message,
            transactionId: response.razorpay_payment_id,
            subscription: verified.subscription,
            invoice: verified.invoice,
          });
        } catch (verifyErr: any) {
          resolve({
            success: false,
            message:
              verifyErr?.message ||
              'Payment could not be verified by the server. Your account was not charged or activated.',
          });
        }
      },
      modal: {
        ondismiss: function () {
          resolve({
            success: false,
            message: 'Checkout was cancelled before payment completed.',
          });
        },
      },
    };

    try {
      // @ts-ignore
      if (typeof window.Razorpay === 'undefined') {
        resolve({
          success: false,
          message: 'Payment gateway script did not load. Please refresh and try again.',
        });
        return;
      }

      // @ts-ignore
      const rzp = new window.Razorpay(rzpOptions);

      rzp.on('payment.failed', function (response: any) {
        resolve({
          success: false,
          message: `Payment failed: ${response.error?.description || 'Transaction declined.'}`,
        });
      });

      rzp.open();
    } catch (error: any) {
      resolve({
        success: false,
        message: error?.message || 'Secure checkout could not be opened.',
      });
    }
  });
};
