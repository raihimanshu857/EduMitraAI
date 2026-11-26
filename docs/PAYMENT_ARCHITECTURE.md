# Payments and subscriptions

The production gateway uses the Razorpay Orders, Payments, Refunds and Subscriptions REST APIs. Local automated tests inject a separate gateway with HMAC-signed events and mutable canonical payment states. Development requires test-mode keys. Configure RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET and RAZORPAY_WEBHOOK_SECRET privately. Configure monthly and yearly plan IDs created in the same Razorpay environment. Checkout receives the environment's public key ID as checkoutKeyId in the order response.

Students submit a course ID, a UUID purchase key and an optional coupon. The API calculates the quoted amount from the published course and the unexpired, currency-matched coupon. Orders are recorded in minor units. The local order ID is the provider receipt. Retried creation looks for that receipt. A local free course uses the existing enrollment route. Gateway checkout requires a positive final price.

Client verification signs the stored provider order ID and payment ID using the checkout secret. The raw webhook route authenticates the exact JSON bytes using the webhook secret before parsing. Both paths fetch the current provider record. A captured payment must match the local order, amount and currency. Fulfillment locks the order and writes the payment, enrollment and confirmation notification in a transaction. Webhook body digests and unique provider IDs deduplicate deliveries. Reconciliation fetches canonical order payments and reuses the same settlement service.

A student can request a full refund for their own verified order. Administrators list requests and submit a provider refund with the refund record ID as the idempotency key. A confirmed full refund revokes the corresponding enrollment. Recorded partial refunds reduce verified revenue. Revenue is reported separately by currency. There is no payout ledger.

Subscription creation records a durable intent before calling Razorpay. An uncertain creation outcome can be recovered through its intent metadata or a signed provider event. A pending subscription has no premium entitlement. Active status and a future paid-through date are required. Immediate cancellation ends premium access once confirmed by the provider. Historical orders remain available in the student's purchase history.

Configure the staging webhook to receive payment capture/failure, refund and subscription lifecycle events at `/api/v1/payments/webhook`. Verify actual checkout, delayed delivery, cancellation and refund against your Razorpay test account before enabling live keys.

Provider contracts use the [Razorpay integration guide](https://razorpay.com/docs/payments/server-integration/nodejs/integration-steps/) and [webhook validation guidance](https://razorpay.com/docs/webhooks/validate-test/).
