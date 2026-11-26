import { Schema, model, type InferSchemaType } from 'mongoose';
import { string, integer, ref, date, values, options } from './fields.js';

const OrderSchema = new Schema(
  {
    userId: ref('User'),
    courseId: ref('Course'),
    billingRevision: integer(0, Number.MAX_SAFE_INTEGER, 0),
    key: string(),
    providerId: string(150, false),
    couponCode: string(80, false),
    amount: integer(),
    currency: { ...string(3), match: /^[A-Z]{3}$/ },
    status: values(['created', 'paid', 'cancelled'] as const, 'created'),
  },
  options,
);
OrderSchema.index({ providerId: 1 }, { unique: true, sparse: true });
OrderSchema.index({ userId: 1, key: 1 }, { unique: true });
export type OrderRecord = InferSchemaType<typeof OrderSchema>;
export const Order = model('Order', OrderSchema);

const PaymentSchema = new Schema(
  {
    orderId: ref('Order'),
    refundedMinor: integer(0, Number.MAX_SAFE_INTEGER, 0),
    providerId: string(),
    amount: integer(),
    currency: { ...string(3), match: /^[A-Z]{3}$/ },
    status: values(['pending', 'verified', 'failed', 'refunded'] as const, 'pending'),
  },
  options,
);
PaymentSchema.index({ orderId: 1, status: 1 });
PaymentSchema.index({ status: 1, createdAt: 1 });
PaymentSchema.index({ providerId: 1 }, { unique: true });
export type PaymentRecord = InferSchemaType<typeof PaymentSchema>;
export const Payment = model('Payment', PaymentSchema);

const SubscriptionSchema = new Schema(
  {
    userId: ref('User'),
    providerId: string(),
    endsAt: date(),
    planId: string(100, false),
    checkoutUrl: string(1000, false),
    status: values(['pending', 'active', 'ended'] as const, 'pending'),
  },
  options,
);
SubscriptionSchema.index({ providerId: 1 }, { unique: true });
export type SubscriptionRecord = InferSchemaType<typeof SubscriptionSchema>;
export const Subscription = model('Subscription', SubscriptionSchema);

const CouponSchema = new Schema(
  {
    code: string(),
    discountMinor: integer(),
    currency: { type: String, default: 'INR', match: /^[A-Z]{3}$/ },
    expiresAt: date(),
    status: values(['active', 'disabled'] as const, 'active'),
  },
  options,
);
CouponSchema.index({ code: 1 }, { unique: true });
export type CouponRecord = InferSchemaType<typeof CouponSchema>;
export const Coupon = model('Coupon', CouponSchema);

const RefundSchema = new Schema(
  {
    paymentId: ref('Payment'),
    key: string(),
    amount: integer(),
    currency: { ...string(3), match: /^[A-Z]{3}$/ },
    status: values(['requested', 'processed', 'failed'] as const, 'requested'),
  },
  options,
);
RefundSchema.index({ key: 1 }, { unique: true });
export type RefundRecord = InferSchemaType<typeof RefundSchema>;
export const Refund = model('Refund', RefundSchema);
