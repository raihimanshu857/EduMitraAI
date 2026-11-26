import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from './client.js';
import { useData, useTask, Field, Status, Result, Empty, money } from './ui.js';
type Success = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};
type Options = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  handler: (v: Success) => void;
  modal: { ondismiss: () => void };
};
type Gateway = new (o: Options) => {
  open: () => void;
  on: (event: string, cb: () => void) => void;
};
let sdk: Promise<Gateway> | undefined;
function gateway() {
  if (!sdk)
    sdk = new Promise<Gateway>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = () => {
        const g = (window as Window & { Razorpay?: Gateway }).Razorpay;
        if (g) resolve(g);
        else reject(new Error('Checkout unavailable'));
      };
      s.onerror = () => {
        sdk = undefined;
        s.remove();
        reject(new Error('Could not load checkout. Try again.'));
      };
      document.head.appendChild(s);
    });
  return sdk;
}
export function Checkout({ id }: { id: string }) {
  const task = useTask(),
    [code, set] = useState(''),
    [order, setOrder] = useState(''),
    key = useRef({ code: '', id: crypto.randomUUID() }),
    [quote, setQuote] = useState('');
  return (
    <div className="stack">
      <Field label="Coupon (optional)">
        <input
          value={code}
          onChange={(e) => {
            set(e.target.value);
            setQuote('');
            key.current = { code: e.target.value, id: crypto.randomUUID() };
          }}
        />
      </Field>
      {code && (
        <button
          disabled={task.busy}
          onClick={() =>
            void task.run(async () => {
              const q = await api('validateCoupon', { body: { courseId: id, coupon: code } });
              setQuote('Discounted price ' + money(q.amount, q.currency));
            }, 'Coupon applied')
          }
        >
          Apply coupon
        </button>
      )}
      <strong>{quote}</strong>
      <button
        disabled={task.busy}
        onClick={() =>
          void task.run(async () => {
            const G = await gateway();
            const o = await api('buy', {
              body: { courseId: id, key: key.current.id, coupon: code || undefined },
            });
            setOrder(o._id);
            if (!o.providerId) throw new Error('Order is pending. Check your receipt.');
            await new Promise<void>((resolve, reject) => {
              const g = new G({
                key: o.checkoutKeyId,
                order_id: o.providerId!,
                amount: o.amount,
                currency: o.currency,
                name: 'EduMitra',
                handler: (r) => {
                  if (r.razorpay_order_id !== o.providerId) {
                    reject(new Error('Order mismatch'));
                    return;
                  }
                  void api('verifyPayment', {
                    body: {
                      orderId: o._id,
                      paymentId: r.razorpay_payment_id,
                      signature: r.razorpay_signature,
                    },
                  }).then(() => resolve(), reject);
                },
                modal: {
                  ondismiss: () =>
                    reject(new Error('Checkout closed. Check your order before retrying.')),
                },
              });
              g.on('payment.failed', () => reject(new Error('Payment failed. Check your order.')));
              g.open();
            });
          }, 'Payment verified')
        }
      >
        Continue to checkout
      </button>
      <Status text={task.msg} />
      {order && <Receipt id={order} />}
    </div>
  );
}
function Receipt({ id }: { id: string }) {
  const q = useData('receipt', { id });
  const { refetch } = q,
    st = q.data?.order.status;
  useEffect(() => {
    if (!st || !['created', 'pending', 'authorized'].includes(st)) return;
    let times = 0;
    const t = setInterval(() => {
      void refetch();
      if (++times >= 15) clearInterval(t);
    }, 4000);
    return () => clearInterval(t);
  }, [st, refetch, id]);
  return (
    <Result q={q}>
      {(v) => (
        <div className="card">
          <h3>Order receipt</h3>
          <p>
            {v.order._id} · {money(v.order.amount, v.order.currency)} · {v.order.status}
          </p>
          {v.payments.map((p) => (
            <p key={p._id}>
              {p.providerId} · {p.status}
            </p>
          ))}
          <button
            onClick={() => {
              const text = [
                'EduMitra order receipt',
                v.order._id,
                new Date(v.order.createdAt).toLocaleString(),
                money(v.order.amount, v.order.currency),
                v.order.status,
                ...v.payments.map((p) => p.providerId + ' · ' + p.status),
              ].join('\n');
              const url = URL.createObjectURL(
                new Blob([text], { type: 'text/plain;charset=utf-8' }),
              );
              const a = document.createElement('a');
              a.href = url;
              a.download = 'EduMitra-receipt-' + id + '.txt';
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            Download receipt
          </button>{' '}
          <button onClick={() => void q.refetch()}>Refresh status</button>{' '}
          <Link to="/app/student/library">My library</Link>
        </div>
      )}
    </Result>
  );
}
export function Billing() {
  const history = useData('purchaseHistory'),
    sub = useData('currentSubscription'),
    plans = useData('plans'),
    t = useTask(),
    [receipt, set] = useState('');
  return (
    <div className="stack">
      <h2>Subscription</h2>
      <Result q={sub}>
        {(s) =>
          s ? (
            <article className="card">
              <p>
                {s.planId} · {s.status} · {new Date(s.endsAt).toLocaleDateString()}
              </p>
              {s.checkoutUrl && (
                <a className="button" href={s.checkoutUrl} rel="noreferrer">
                  Continue subscription checkout
                </a>
              )}
              <button
                disabled={t.busy}
                onClick={() => {
                  if (confirm('Cancel your subscription?'))
                    void t.run(() => api('cancelSubscription'), 'Cancellation requested');
                }}
              >
                Cancel subscription
              </button>
            </article>
          ) : (
            <Result q={plans}>
              {(p) =>
                p.length ? (
                  p.map((plan) => (
                    <button
                      key={plan.frequency}
                      disabled={t.busy}
                      onClick={() =>
                        void t.run(async () => {
                          const next = await api('subscribe', {
                            body: { frequency: plan.frequency },
                          });
                          if (next.checkoutUrl && new URL(next.checkoutUrl).protocol === 'https:')
                            window.location.assign(next.checkoutUrl);
                        }, 'Subscription created')
                      }
                    >
                      Subscribe {plan.frequency} · {money(plan.amount, plan.currency)}
                    </button>
                  ))
                ) : (
                  <Empty>No subscription plans available.</Empty>
                )
              }
            </Result>
          )
        }
      </Result>
      <h2>Purchase history</h2>
      <Result q={history}>
        {(rows) =>
          rows.length ? (
            rows.map((o) => (
              <article key={o._id} className="card">
                <strong>{money(o.amount, o.currency)}</strong>
                <p>
                  {new Date(o.createdAt).toLocaleString()} · {o.status}
                </p>
                <button onClick={() => set(o._id)}>View receipt</button>
                {['paid', 'captured', 'fulfilled'].includes(o.status) && (
                  <button
                    disabled={t.busy}
                    onClick={() => {
                      if (confirm('Request a refund for this order?'))
                        void t.run(
                          () => api('requestRefund', { body: { orderId: o._id } }),
                          'Refund requested',
                        );
                    }}
                  >
                    Request refund
                  </button>
                )}
              </article>
            ))
          ) : (
            <Empty>You have no purchases yet.</Empty>
          )
        }
      </Result>
      {receipt && <Receipt id={receipt} />}
      <Status text={t.msg} />
    </div>
  );
}
