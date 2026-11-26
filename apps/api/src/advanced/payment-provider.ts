import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { check } from '../core/errors.js';
import { env } from '../core/runtime.js';
import { tuning } from '../../../../packages/config/src/advanced.js';
const remoteOrder = z.object({
  id: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  receipt: z.string().nullable(),
});
const remotePayment = z.object({
  id: z.string(),
  order_id: z.string(),
  status: z.string(),
  amount: z.number().int(),
  currency: z.string(),
  amount_refunded: z.number().int().default(0),
});
const remoteSub = z.object({
  id: z.string(),
  plan_id: z.string(),
  status: z.string(),
  current_end: z.number().nullable().optional(),
  short_url: z.string().optional(),
  notes: z.unknown().optional(),
});
const remoteRefund = z.object({
  id: z.string(),
  payment_id: z.string(),
  amount: z.number().int(),
  status: z.string(),
  receipt: z.string().nullable().optional(),
});
export type RemotePayment = z.infer<typeof remotePayment>;
export interface Gateway {
  readonly publicKey: string;
  plan(id: string): Promise<{ name: string; amount: number; currency: string }>;
  ready(): void;
  findSubscription(intent: string, since: Date): Promise<z.infer<typeof remoteSub> | undefined>;
  order(receipt: string, amount: number, currency: string): Promise<z.infer<typeof remoteOrder>>;
  payment(id: string): Promise<RemotePayment>;
  payments(order: string): Promise<RemotePayment[]>;
  subscription(plan: string, cycles: number, receipt: string): Promise<z.infer<typeof remoteSub>>;
  fetchSubscription(id: string): Promise<z.infer<typeof remoteSub>>;
  cancel(id: string): Promise<z.infer<typeof remoteSub>>;
  refund(id: string, amount: number, receipt: string): Promise<z.infer<typeof remoteRefund>>;
  verify(data: string | Buffer, signature: string, webhook?: boolean): boolean;
}
export function hmacValid(data: string | Buffer, signature: string, secret: string) {
  if (!/^[\da-f]{64}$/.test(signature)) return false;
  return timingSafeEqual(
    createHmac('sha256', secret).update(data).digest(),
    Buffer.from(signature, 'hex'),
  );
}
export class Razorpay implements Gateway {
  get publicKey() {
    return tuning.RAZORPAY_KEY_ID ?? '';
  }
  ready() {
    const key = tuning.RAZORPAY_KEY_ID;
    check(
      key &&
        tuning.RAZORPAY_KEY_SECRET &&
        (env.NODE_ENV === 'production' || key.startsWith('rzp_test_')),
      503,
      'PAYMENTS_UNAVAILABLE',
      'Payment provider unavailable',
    );
  }
  async plan(id: string) {
    const p = await this.request(
      'plans/' + encodeURIComponent(id),
      z.object({
        item: z.object({
          name: z.string(),
          amount: z.number().int().nonnegative(),
          currency: z.string(),
        }),
      }),
    );
    return p.item;
  }
  async findSubscription(intent: string, since: Date) {
    for (let skip = 0; skip < 10000; skip += 100) {
      const result = await this.request(
        'subscriptions?count=100&skip=' +
          skip +
          '&from=' +
          Math.floor((since.getTime() - 60000) / 1000),
        z.object({ items: z.array(remoteSub) }),
      );
      const found = result.items.find(
        (r) => z.object({ intent: z.literal(intent) }).safeParse(r.notes).success,
      );
      if (found || result.items.length < 100) return found;
    }
    throw new Error('Subscription lookup limit reached');
  }
  async request<T extends z.ZodType>(
    path: string,
    schema: T,
    body?: object,
    extra: Record<string, string> = {},
  ) {
    const key = tuning.RAZORPAY_KEY_ID,
      secret = tuning.RAZORPAY_KEY_SECRET;
    check(
      key && secret && (env.NODE_ENV === 'production' || key.startsWith('rzp_test_')),
      503,
      'PAYMENTS_UNAVAILABLE',
      'Configure Razorpay test credentials for development',
    );
    const res = await fetch('https://api.razorpay.com/v1/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        authorization: 'Basic ' + Buffer.from(key + ':' + secret).toString('base64'),
        'content-type': 'application/json',
        ...extra,
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    check(res.ok, 502, 'PAYMENT_PROVIDER', 'Payment provider request failed');
    return schema.parse(await res.json());
  }
  async order(receipt: string, amount: number, currency: string) {
    const prior = await this.request(
      'orders?receipt=' + encodeURIComponent(receipt),
      z.object({ items: z.array(remoteOrder) }),
    );
    return (
      prior.items.find((o) => o.receipt === receipt) ??
      (await this.request('orders', remoteOrder, { amount, currency, receipt }))
    );
  }
  payment(id: string) {
    return this.request('payments/' + encodeURIComponent(id), remotePayment);
  }
  async payments(id: string) {
    return (
      await this.request(
        'orders/' + encodeURIComponent(id) + '/payments',
        z.object({ items: z.array(remotePayment) }),
      )
    ).items;
  }
  subscription(plan: string, cycles: number, receipt: string) {
    return this.request('subscriptions', remoteSub, {
      plan_id: plan,
      total_count: cycles,
      quantity: 1,
      customer_notify: 0,
      notes: { intent: receipt },
    });
  }
  fetchSubscription(id: string) {
    return this.request('subscriptions/' + encodeURIComponent(id), remoteSub);
  }
  cancel(id: string) {
    return this.request('subscriptions/' + encodeURIComponent(id) + '/cancel', remoteSub, {
      cancel_at_cycle_end: 0,
    });
  }
  refund(id: string, amount: number, receipt: string) {
    return this.request(
      'payments/' + encodeURIComponent(id) + '/refund',
      remoteRefund,
      { amount, receipt },
      { 'X-Refund-Idempotency': receipt },
    );
  }
  verify(data: string | Buffer, signature: string, webhook = false) {
    const secret = webhook ? tuning.RAZORPAY_WEBHOOK_SECRET : tuning.RAZORPAY_KEY_SECRET;
    check(secret, 503, 'PAYMENTS_UNAVAILABLE', 'Payment verification unavailable');
    return hmacValid(data, signature, secret);
  }
}
