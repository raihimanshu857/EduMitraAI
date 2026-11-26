import { invalidateMetrics } from '../core/metrics-cache.js';
import express, { Router } from 'express';
import mongoose from 'mongoose';
import { randomUUID, createHash } from 'node:crypto';
import { z } from 'zod';
import {
  Course,
  Coupon,
  Order,
  Payment,
  Subscription,
  Enrollment,
  Refund,
  WebhookReceipt,
  Work,
} from '../db/models.js';
import { check, found, acknowledged } from '../core/errors.js';
import { route } from '../core/routes.js';
import { audit } from '../identity/service.js';
import { redis } from '../core/runtime.js';
import { tuning } from '../../../../packages/config/src/advanced.js';
import { type Gateway, type RemotePayment } from './payment-provider.js';
import { notify } from './notifications.js';
export const planIds = () =>
  Object.entries({
    monthly: tuning.RAZORPAY_MONTHLY_PLAN,
    yearly: tuning.RAZORPAY_YEARLY_PLAN,
  }).flatMap(([frequency, providerId]) => (providerId ? [{ frequency, providerId }] : []));
async function locked<T>(key: string, run: () => Promise<T>) {
  const lease = randomUUID();
  key = 'edu:billing:' + key;
  check(
    await redis.set(key, lease, 'EX', 60, 'NX'),
    409,
    'BUSY',
    'Another payment request is in progress',
  );
  try {
    return await run();
  } finally {
    await redis.eval(
      "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end",
      1,
      key,
      lease,
    );
  }
}
async function quote(courseId: string, coupon?: string) {
  const course = found(await Course.findOne({ _id: courseId, status: 'published' }));
  let discount = 0;
  if (coupon) {
    const row = found(
      await Coupon.findOne({
        code: coupon.toUpperCase(),
        currency: course.currency,
        status: 'active',
        expiresAt: { $gt: new Date() },
      }),
    );
    discount = Math.min(course.amount, row.discountMinor);
  }
  return { amount: course.amount - discount, currency: course.currency, discount };
}
export async function settle(orderId: string, remote: RemotePayment) {
  const order = found(
    await Order.findOneAndUpdate({ _id: orderId }, { $inc: { billingRevision: 1 } }, { new: true }),
  );
  check(
    remote.order_id === order.providerId &&
      remote.amount === order.amount &&
      remote.currency === order.currency,
    409,
    'PAYMENT_MISMATCH',
    'Provider order, currency or amount differs',
  );
  let p = await Payment.findOne({ providerId: remote.id });
  if (p)
    check(p.orderId.equals(order._id), 409, 'PAYMENT_MISMATCH', 'Payment belongs to another order');
  if (!p)
    p = new Payment({
      orderId: order._id,
      providerId: remote.id,
      amount: order.amount,
      currency: order.currency,
    });
  p.refundedMinor = Math.max(p.refundedMinor ?? 0, remote.amount_refunded);
  check(p.refundedMinor <= p.amount, 502, 'REFUND', 'Invalid provider refund total');
  if (remote.amount_refunded === remote.amount && remote.amount > 0) {
    p.status = 'refunded';
    await p.save();
    await Enrollment.updateOne({ paymentId: p._id }, { status: 'revoked' });
    await Refund.updateMany({ paymentId: p._id }, { status: 'processed' });
    await notify(
      String(order.userId),
      'payment',
      'Your course payment has been refunded.',
      'refund:' + p.id,
    );
    return p;
  }
  if (p.status === 'refunded' || p.status === 'verified') {
    await p.save();
    return p;
  }
  if (remote.status !== 'captured') {
    p.status = remote.status === 'failed' ? 'failed' : 'pending';
    await p.save();
    return p;
  }
  p.status = 'verified';
  await p.save();
  await Course.updateOne({ _id: order.courseId }, { $inc: { revision: 1 } });
  order.status = 'paid';
  await order.save();
  const existing = await Enrollment.findOne({ courseId: order.courseId, userId: order.userId });
  if (!existing) {
    await Enrollment.create({
      courseId: order.courseId,
      userId: order.userId,
      source: 'payment',
      paymentId: p._id,
    });
    await Course.updateOne({ _id: order.courseId }, { $inc: { enrollmentCount: 1 } });
  } else if (existing.status === 'revoked' && existing.paymentId) {
    const old = await Payment.findById(existing.paymentId);
    if (old?.status === 'refunded') {
      existing.paymentId = p._id;
      existing.status = existing.percent === 100 ? 'completed' : 'active';
      await existing.save();
    }
  }
  await notify(
    String(order.userId),
    'payment',
    'Payment confirmed. Your course receipt is available.',
    'paid:' + p.id,
  );
  return p;
}
async function applySub(userId: string, r: Awaited<ReturnType<Gateway['fetchSubscription']>>) {
  check(
    planIds().some((p) => p.providerId === r.plan_id),
    409,
    'PLAN',
    'Unknown subscription plan',
  );
  const endsAt = new Date((r.current_end ?? 0) * 1000);
  const status =
    r.status === 'active' && endsAt > new Date()
      ? 'active'
      : ['cancelled', 'expired', 'completed'].includes(r.status)
        ? 'ended'
        : 'pending';
  const sub = await Subscription.findOne({ providerId: r.id });
  if (sub?.status === 'ended') return sub;
  check(
    !sub || String(sub.userId) === userId,
    409,
    'SUBSCRIPTION',
    'Subscription ownership mismatch',
  );
  return Subscription.findOneAndUpdate(
    { providerId: r.id, userId },
    { $set: { planId: r.plan_id, endsAt, status, checkoutUrl: r.short_url } },
    { upsert: true, new: true },
  );
}
export async function reconcile(gateway: Gateway, id: string) {
  const order = await Order.findById(id);
  if (!order?.providerId) return;
  for (const p of await gateway.payments(order.providerId))
    await mongoose.connection.transaction(() => settle(id, p));
}
export function commerce(gateway: Gateway) {
  const router = Router();
  route(router, 'pendingRefunds', async () =>
    Refund.find({ status: 'requested' }).sort({ createdAt: 1 }).limit(100),
  );
  const cache = new Map<string, { until: number; data: Awaited<ReturnType<Gateway['plan']>> }>();
  route(router, 'plans', async () =>
    Promise.all(
      planIds().map(async (p) => {
        let item = cache.get(p.providerId);
        if (!item || item.until < Date.now()) {
          item = { until: Date.now() + 300000, data: await gateway.plan(p.providerId) };
          cache.set(p.providerId, item);
        }
        return { ...p, ...item.data };
      }),
    ),
  );
  route(router, 'validateCoupon', async (_c, b) => quote(b.courseId, b.coupon));
  route(router, 'coupon', async (c, b) => {
    await Coupon.create({ ...b, code: b.code.toUpperCase() });
    await audit(c, 'coupon.create', b.code);
    return acknowledged;
  });
  route(
    router,
    'buy',
    async (c, b) =>
      locked('order:' + c.actor.userId + ':' + b.key, async () => {
        const userId = c.actor.userId;
        let order = await Order.findOne({ userId, key: b.key });
        if (!order) {
          gateway.ready();
          check(
            !(await Enrollment.exists({
              userId,
              courseId: b.courseId,
              status: { $ne: 'revoked' },
            })),
            409,
            'ENROLLED',
            'Already enrolled',
          );
          const price = await quote(b.courseId, b.coupon);
          check(price.amount > 0, 422, 'FREE', 'Checkout requires a positive price');
          order = await Order.create({
            userId,
            key: b.key,
            courseId: b.courseId,
            amount: price.amount,
            currency: price.currency,
            couponCode: b.coupon?.toUpperCase(),
          });
        }
        check(
          String(order.courseId) === b.courseId && order.couponCode === b.coupon?.toUpperCase(),
          409,
          'KEY_CONFLICT',
          'Idempotency key has different purchase details',
        );
        if (!order.providerId) {
          const remote = await gateway.order(order.id, order.amount, order.currency);
          check(
            remote.receipt === order.id &&
              remote.amount === order.amount &&
              remote.currency === order.currency,
            502,
            'ORDER',
            'Invalid provider order',
          );
          order.providerId = remote.id;
          await order.save();
        }
        return { ...order.toJSON(), checkoutKeyId: gateway.publicKey };
      }),
    true,
  );
  route(
    router,
    'verifyPayment',
    async (c, b) => {
      const order = found(await Order.findOne({ _id: b.orderId, userId: c.actor.userId }));
      check(
        order.providerId && gateway.verify(order.providerId + '|' + b.paymentId, b.signature),
        400,
        'SIGNATURE',
        'Invalid checkout signature',
      );
      const p = await gateway.payment(b.paymentId);
      check(p.id === b.paymentId, 409, 'PAYMENT', 'Unexpected payment');
      const result = await mongoose.connection.transaction(() => settle(order.id, p));
      check(result.status === 'verified', 409, 'UNCAPTURED', 'Payment is not captured');
      return result;
    },
    true,
  );
  route(router, 'purchaseHistory', async (c) =>
    Order.find({ userId: c.actor.userId }).sort({ createdAt: -1 }).limit(100),
  );
  route(router, 'receipt', async (c) => {
    const order = found(await Order.findOne({ _id: c.id, userId: c.actor.userId }));
    return { order, payments: await Payment.find({ orderId: c.id }) };
  });
  route(
    router,
    'subscribe',
    async (c, b) =>
      locked('sub:' + c.actor.userId, async () => {
        gateway.ready();
        const userId = c.actor.userId;
        const existing = await Subscription.findOne({
          userId,
          status: { $in: ['pending', 'active'] },
        });
        if (existing) return existing;
        const plan = found(planIds().find((p) => p.frequency === b.frequency));
        const key = 'sub-intent:' + userId;
        const intent = await Work.findOneAndUpdate(
          { key },
          {
            $setOnInsert: {
              kind: 'subscription-intent',
              target: userId,
              dueAt: new Date(),
              status: 'running',
            },
          },
          { upsert: true, new: true, includeResultMetadata: true },
        );
        const record = found(intent.value);
        const r = intent.lastErrorObject?.updatedExisting
          ? await gateway.findSubscription(record.id, record.createdAt)
          : await gateway.subscription(
              plan.providerId,
              b.frequency === 'monthly' ? 120 : 10,
              record.id,
            );
        check(r, 409, 'SUB_PENDING', 'Awaiting provider confirmation of the previous request');
        return applySub(userId, r);
      }),
    true,
  );
  route(router, 'currentSubscription', async (c) =>
    Subscription.findOne({ userId: c.actor.userId }).sort({ createdAt: -1 }),
  );
  route(
    router,
    'cancelSubscription',
    async (c) =>
      locked('sub:' + c.actor.userId, async () => {
        const row = found(
          await Subscription.findOne({
            userId: c.actor.userId,
            status: { $in: ['active', 'pending'] },
          }),
        );
        const r = await gateway.cancel(row.providerId);
        const result = await applySub(c.actor.userId, r);
        if (result.status === 'ended')
          await Work.deleteOne({ key: 'sub-intent:' + c.actor.userId });
        return result;
      }),
    true,
  );
  route(router, 'requestRefund', async (c, b) => {
    const order = found(
      await Order.findOne({ _id: b.orderId, userId: c.actor.userId, status: 'paid' }),
    );
    const p = found(await Payment.findOne({ orderId: order._id, status: 'verified' }));
    return Refund.findOneAndUpdate(
      { key: 'full:' + p.id },
      { $setOnInsert: { paymentId: p._id, amount: p.amount, currency: p.currency } },
      { upsert: true, new: true },
    );
  });
  route(
    router,
    'processRefund',
    async (c) =>
      locked('refund:' + c.id, async () => {
        const row = found(await Refund.findById(c.id));
        if (row.status === 'processed') return row;
        const p = found(await Payment.findById(row.paymentId));
        const remote = await gateway.refund(p.providerId, row.amount, row.id);
        check(
          remote.payment_id === p.providerId && remote.amount === row.amount,
          502,
          'REFUND',
          'Refund mismatch',
        );
        const current = await gateway.payment(p.providerId);
        await mongoose.connection.transaction(async () => {
          await settle(String(p.orderId), current);
          await audit(c, 'refund.process', row.id);
        });
        return Refund.findById(row._id);
      }),
    true,
  );
  return router;
}
const hookShape = z.object({
  event: z.string(),
  payload: z.object({
    payment: z.object({ entity: z.object({ id: z.string() }) }).optional(),
    refund: z.object({ entity: z.object({ payment_id: z.string() }) }).optional(),
    subscription: z.object({ entity: z.object({ id: z.string() }) }).optional(),
  }),
});
export function webhook(gateway: Gateway) {
  const router = Router();
  router.post(
    '/api/v1/payments/webhook',
    express.raw({ type: 'application/json', limit: '128kb' }),
    async (req, res) => {
      check(
        Buffer.isBuffer(req.body) &&
          gateway.verify(req.body, req.get('x-razorpay-signature') ?? '', true),
        400,
        'SIGNATURE',
        'Invalid webhook signature',
      );
      const key = createHash('sha256').update(req.body).digest('hex');
      if (!(await WebhookReceipt.exists({ key }))) {
        let json: unknown;
        try {
          json = JSON.parse(req.body.toString());
        } catch {
          throw new Error('Invalid provider JSON');
        }
        const hook = hookShape.parse(json);
        const pid = hook.payload.payment?.entity.id ?? hook.payload.refund?.entity.payment_id;
        const p = pid && !hook.payload.subscription ? await gateway.payment(pid) : null;
        const sub = hook.payload.subscription
          ? await gateway.fetchSubscription(hook.payload.subscription.entity.id)
          : null;
        await mongoose.connection.transaction(async () => {
          const claimed = await WebhookReceipt.updateOne(
            { key },
            { $setOnInsert: { expiresAt: new Date(Date.now() + 90 * 86400000) } },
            { upsert: true },
          );
          if (!claimed.upsertedCount) return;
          if (p) {
            const order = found(await Order.findOne({ providerId: p.order_id }));
            await settle(order.id, p);
          }
          if (sub) {
            const existing = await Subscription.findOne({ providerId: sub.id });
            const notes = z
              .object({ intent: z.string().regex(/^[a-f0-9]{24}$/) })
              .safeParse(sub.notes);
            const intent = notes.success
              ? await Work.findOne({ _id: notes.data.intent, kind: 'subscription-intent' })
              : null;
            const userId = existing ? String(existing.userId) : found(intent).target;
            const updated = await applySub(userId, sub);
            if (updated.status === 'ended') await Work.deleteOne({ key: 'sub-intent:' + userId });
          }
        });
      }
      await invalidateMetrics();
      res.json({ data: acknowledged, requestId: res.locals.requestId });
    },
  );
  return router;
}
