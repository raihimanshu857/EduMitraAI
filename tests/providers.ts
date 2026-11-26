import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import type { Gateway, RemotePayment } from '../apps/api/src/advanced/payment-provider.js';
import type { TutorProvider, Turn } from '../apps/api/src/advanced/ai-provider.js';
/** Test fixtures, injected by Vitest. Production entry points never import this module. */
export class TestTutor implements TutorProvider {
  readonly model = 'test-only-tutor';
  calls = 0;
  fail = false;
  async embed(texts: string[]) {
    return texts.map(() => [1, 0, 0]);
  }
  async safe(text: string) {
    return !text.includes('test-blocked-input');
  }
  async generate(turns: Turn[], emit: (s: string) => Promise<void>, signal: AbortSignal) {
    this.calls++;
    signal.throwIfAborted();
    if (this.fail) throw new Error('Test provider unavailable');
    const data = JSON.parse(turns.at(-1)!.content);
    if (data.lesson) {
      await emit(
        JSON.stringify({ prompt: 'Count the objects', choices: ['four', 'five'], answer: 'four' }),
      );
      return { input: 30, output: 12 };
    }
    const source = data.sources[0].text;
    await emit('Test-only explanation from the course: ');
    await emit(source + ' [1]');
    return { input: 60, output: 12 };
  }
}
export class TestGateway implements Gateway {
  readonly publicKey = 'rzp_test_fixture';
  async plan() {
    return { name: 'Test subscription', amount: 12000, currency: 'INR' };
  }
  readonly secret = randomUUID();
  readonly hook = randomUUID();
  readonly charges = new Map<string, RemotePayment>();
  readonly orders = new Map<
    string,
    { id: string; receipt: string; amount: number; currency: string }
  >();
  readonly subs = new Map<
    string,
    {
      id: string;
      plan_id: string;
      status: string;
      current_end: number;
      short_url: string;
      notes: { intent: string };
    }
  >();
  ready() {}
  async findSubscription(intent: string) {
    return [...this.subs.values()].find((s) => s.notes.intent === intent);
  }
  async order(receipt: string, amount: number, currency: string) {
    const row = this.orders.get(receipt) ?? {
      id: 'order_' + randomUUID(),
      receipt,
      amount,
      currency,
    };
    this.orders.set(receipt, row);
    return row;
  }
  charge(order: string, status: string, amount: number, currency: string) {
    const row = {
      id: 'pay_' + randomUUID(),
      order_id: order,
      status,
      amount,
      currency,
      amount_refunded: 0,
    };
    this.charges.set(row.id, row);
    return row;
  }
  async payment(id: string) {
    const p = this.charges.get(id);
    if (!p) throw new Error('Unknown test charge');
    return { ...p };
  }
  async payments(id: string) {
    return [...this.charges.values()].filter((p) => p.order_id === id);
  }
  sign(data: string | Buffer, hook = false) {
    return createHmac('sha256', hook ? this.hook : this.secret)
      .update(data)
      .digest('hex');
  }
  verify(data: string | Buffer, sig: string, hook = false) {
    return (
      /^[0-9a-f]{64}$/.test(sig) &&
      timingSafeEqual(Buffer.from(this.sign(data, hook), 'hex'), Buffer.from(sig, 'hex'))
    );
  }
  async refund(id: string, amount: number, receipt: string) {
    const p = this.charges.get(id)!;
    p.status = 'refunded';
    p.amount_refunded = amount;
    return { id: 'refund_' + receipt, payment_id: id, amount, status: 'processed', receipt };
  }
  async subscription(plan: string, _cycles: number, intent: string) {
    const row = {
      id: 'sub_' + randomUUID(),
      plan_id: plan,
      status: 'created',
      current_end: 0,
      short_url: 'https://example.test/checkout',
      notes: { intent },
    };
    this.subs.set(row.id, row);
    return row;
  }
  async fetchSubscription(id: string) {
    return this.subs.get(id)!;
  }
  async cancel(id: string) {
    const row = this.subs.get(id)!;
    row.status = 'cancelled';
    return row;
  }
}
