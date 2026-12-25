# Checkout retry flow

24 December 2026 · Current behaviour of the cart, Express API and Supabase

[Payment IDs and sessions](#payment-ids-and-session-statuses) · [Status comparison](#how-to-read-the-statuses-together) · [Decisions to revisit](#decisions-to-revisit)

**A buyer can resume the original Stripe session after a decline or a return to the cart.** The browser must still have the same checkout key, the order must match the current cart and Stripe must report an open, unpaid session.

**The main decision for review is when to allow a new order.** The cart discards its key on every HTTP 409. A later click can start another order even when Stripe has completed checkout and the first payment is still awaiting confirmation.

## What the buyer can retry

| Buyer action | Request under `POST /api/v1/stripe/` | Effect |
| --- | --- | --- |
| **Retry** under the cart totals | `checkout-quote` | Refreshes prices and voucher eligibility. Creates no order. Guests can request quotes. |
| **Checkout** in the cart | `create-checkout-session` | A signed-in buyer submits the current quote. The API creates an order or looks up the previous one. |
| Try another payment method inside Stripe | No new cart request | The buyer can try again while the hosted session remains open. |
| **Check again** on the return page | `checkout-status` | Reads the signed-in buyer’s stored payment status. Creates no order or payment. |

“Could not contact checkout. Please try again.” is the [storefront fallback](../src/services/checkout.ts) when it has no API error message to display. A failed quote cannot place an order. A lost response **after submission** can mean the order already exists.

## How Checkout chooses an order

```mermaid
flowchart TD
    A["Buyer clicks Checkout with a quote"] --> B["Save or reuse checkoutKey in this tab"]
    B --> C{"Does the recalculated quote match?"}
    C -->|No| X["409 · Clear saved checkout and refresh quote"]
    C -->|Yes| D{"Order found by checkoutKey?"}
    D -->|No| E["Create pending order and line items"]
    E -->|Card or FPX| F["Create and link Stripe session"]
    F --> G["Open Stripe Checkout"]
    E -->|Credit| H["Confirm credit order"]
    D -->|Yes| I{"Do buyer, items and terms match?"}
    I -->|No| X
    I -->|Yes| J{"Which payment path?"}
    J -->|Credit| K{"Already confirmed on credit?"}
    K -->|Yes| L["Return existing credit confirmation"]
    K -->|No| X
    J -->|Stripe| M{"Can the session resume?"}
    M -->|Open and verified| G
    M -->|Closed or unavailable URL| X
    M -->|Verification failed| N["500 · Keep key and refresh quote"]
```

### What counts as the same checkout?

1. **Browser.** On submission, the [cart hook](../src/hooks/use-cart-checkout.ts) saves a [snapshot](../src/lib/checkout-retry.ts) in `sessionStorage` under `checkout:<userId>`. It reuses the UUID when selected product slugs and quantities, address ID and applied voucher text match. Reordering items or editing an unselected quantity keeps the key. Changing any compared value generates a new key on the next submission.
2. **API.** The [checkout service](../be/src/services/checkout.ts) recalculates the quote and compares `quoteId` before looking up `orders.checkout_key`. For an existing order, it [compares](../be/src/services/checkoutRetry.ts) buyer, address, code ID, credit days, discount, currency and every product ID, quantity and unit price. Two baskets with the same total can still fail this check.
3. **Stripe.** The order must be `pending` with payment `unpaid`, `pending` or `failed`. The linked session must be `open` and `unpaid`, have a URL and match the order ID, currency and amount. The API returns the original URL. Reopening it leaves the recorded payment status unchanged.

The database enforces [one order per checkout key](../supabase/migrations/20261218132343_retry_checkout_payment.sql). A tab without the snapshot, another device or a changed selection can produce a different key for the same buyer. Creating a new key leaves the older session untouched.

## What happens after a failure?

A submission error refreshes the quote. The buyer must click **Checkout** again to resubmit.

| Situation | Immediate result | Next attempt |
| --- | --- | --- |
| Response lost after the API linked Stripe | The browser keeps the key. | The same key can recover the original URL. If the request never arrived, the API can create the first order. |
| Invalid input, expired login or authentication outage | HTTP 400, 401 or 503. The key stays saved. | Correct the input, sign in again or wait for recovery. Changed details may generate a new key. |
| Stripe lookup fails, session ID is missing or Stripe returns inconsistent order details | HTTP 500. The API creates no replacement. | The same key retries verification. An order stuck without a session ID can keep failing. |
| Stripe session creation or linking fails after order creation | The API attempts to expire any known session and mark the order `cancelled / failed`. The browser keeps the key on 500. | If cancellation succeeded, the next unchanged submission gets 409. A further click can create a fresh order. |
| Quote or order details changed, order closed, or Stripe session closed, paid or missing its URL | HTTP 409. The cart clears the snapshot. | The next click uses a fresh key. The UI has no separate confirmation step for starting over. |

**Credit orders** bypass Stripe. The API confirms a new credit order immediately. A matching retry of that confirmed order returns the same terms and total. Success clears the snapshot and refreshes the cart.

## From decline to confirmation

For example, a buyer checks out two items for RM300, sees a card decline, returns to the cart and tries again.

| Step | Order / payment | What changes |
| --- | --- | --- |
| 1. Stripe session linked | `pending / pending` | The order stores the session ID. |
| 2. Card declined while the session is open | `pending / failed` | The webhook records the failed attempt and leaves the failed payment intent unassigned. |
| 3. Buyer returns to the cart and clicks Checkout unchanged | `pending / failed` | The original key, order and session are reused. |
| 4. Successful payment webhook arrives | `confirmed / paid` | The original order records the successful intent. The database subtracts only purchased quantities from the account cart. |

Other outcomes depend on the [webhook handler](../be/src/services/paymentEvents.ts) and [database transition rules](../supabase/migrations/20261218132343_retry_checkout_payment.sql).

- **Buyer leaves Stripe.** The [cancel page](../src/pages/payment-cancel-page.tsx) displays “No charge was made” without checking payment or cancelling the order.
- **Session completes unpaid.** The order stays unchanged until a later event. Asynchronous success confirms payment. Asynchronous failure sets `cancelled / failed`.
- **Session expires.** The order becomes `cancelled / unpaid`, or `cancelled / failed` after a decline. A matching late paid event can reverse an automatic expiry or payment failure. Stale declines and expiry events cannot undo a paid order.

The [return page](../src/pages/payment-success-page.tsx) uses the saved key and URL session ID. The API checks both against the signed-in buyer’s order. [Polling](../src/hooks/use-payment-status.ts) runs every two seconds until paid, cancelled, an error after one retry, or 30 successful responses. **Check again** remains available while both IDs exist and the order is neither paid nor closed. After verification, the browser replaces the matching snapshot with a receipt key. [Cart cleanup](../supabase/migrations/20261219123834_cart_merge_and_confirmation.sql) runs on database confirmation even if the buyer closes the tab.

## Decisions to revisit

| Priority | Scenario to walk through | Decision |
| --- | --- | --- |
| 1 | Stripe completes checkout, payment is pending, and the buyer retries from the cart. A 409 clears the key. A later click can create a second order before the first settles. | Should the API distinguish “awaiting payment” from “expired” and direct the buyer to status checking before allowing another order? |
| 2 | Stripe accepts session creation but the response is lost before the backend stores the ID. The [Stripe call](../be/src/payments/stripeCheckout.ts) supplies no explicit order-based idempotency key. | Should the backend recover the original session using a stable key and reconcile incomplete orders before allowing a replacement? |
| 3 | A buyer changes the address or switches devices while the old session is still open. | Should the account show existing pending orders and offer a choice to resume or explicitly replace one? |
| 4 | A buyer follows the cancel link while a payment update is delayed. | Should the page verify status or use neutral wording until the outcome is known? |

For a walkthrough, use [PAY-03 through PAY-15](2026-12-19-commerce-test-cases.md#payment-success-failure-and-retry). Existing tests cover [browser key reuse](../src/lib/checkout-retry.test.ts), [API retries and credit orders](../be/tests/checkout.test.ts) and [a decline followed by successful payment](../supabase/tests/database/checkout_payment_retry.test.sql).

## Payment IDs and session statuses

**There is no separate `cartId` in this app.** The buyer owns a changing list of products. Each checkout takes a selection from that list. A single buyer can have many orders, each with its own checkout key.

### Follow one RM300 purchase

These short labels illustrate one purchase of two units at RM150 each.

| Step | What the system knows |
| --- | --- |
| 1. Cart | Buyer `U1` has two units of product `P1`. The account cart row is identified by `(U1, P1)`. |
| 2. Quote | The server calculates 30,000 sen and returns `quoteId = Q1`. The buyer can still edit the cart. |
| 3. Submit | The tab saves `checkoutKey = K1`. The API verifies the buyer and quote, then creates order `O1` with order number `#1042`. |
| 4. Open Stripe | The API sends `O1` to Stripe and saves the returned session ID `cs_A` on the order. The browser opens the URL for `cs_A`. |
| 5. Decline and retry | A decline event leaves `O1` pending. If the buyer retries unchanged while the session is open, the app reuses `K1`, `O1` and `cs_A`. |
| 6. Pay | A signed Stripe event identifies `O1`, `cs_A` and the successful payment intent `pi_B`. The database verifies the references, amount and currency, then records the payment. |
| 7. Return | The browser supplies `K1` from tab storage and `cs_A` from the URL. The API verifies `U1` and reads the order. If the webhook has yet to arrive, the page waits. |

### Three meanings of session

| Session | What it controls | What it means if lost |
| --- | --- | --- |
| [Supabase login](https://supabase.com/docs/guides/auth/sessions) | The login has its own `session_id`. The [API](../be/src/middleware/auth.ts) verifies the access token to obtain `user.id`. | The buyer may need to sign in again. Their order remains associated with the same account. |
| [Browser tab](../src/lib/checkout-retry.ts) | `sessionStorage` holds the active checkout under `checkout:<userId>`. After verified payment, `checkout:<userId>:paid` holds the same key for receipt reloads. | The app may lose the link to the order. The order and Stripe session can still exist. |
| [Stripe Checkout Session](https://docs.stripe.com/api/checkout/sessions/object) | `cs_…` identifies the hosted checkout. The `session_id` in `/payment/success?session_id=…` is this Stripe ID. | An expired session cannot accept another payment. Leaving the hosted page alone does not expire it. |

### Where the other IDs come from

| Field | Purpose in this app |
| --- | --- |
| `user.id`, `cart_items.user_id`, `orders.customer_id` | The same Supabase account ID. The [order repository](../be/src/repositories/orders.ts) records the verified buyer. A Stripe Customer ID is separate and this flow does not use one for ownership. |
| `cartKey`, `mergeId` | [React Query](../src/services/cart.ts) caches the cart under `["cart", userId]` or `["cart", "guest"]`. Each nonempty [guest cart save](../src/services/guest-cart.ts) creates a new `mergeId` in local storage. The database uses `(user_id, merge_id)` to prevent adding that saved cart twice at sign-in. |
| `productId`, `slug`, `order_items.id` | The API prices products by ID. The browser compares slugs and quantities when reusing a key. Each purchased line gets a separate database ID and references both the product and order. |
| `addressId`, `checkout_code_id` | The selected address ID and the database ID resolved from any voucher or credit code. The backend compares both when resuming. |
| `quoteId` | The [pricing service](../be/src/services/checkoutPricing.ts) computes a hash of the quoted lines, amounts, currency, terms and code ID. Identical inputs can produce the same quote across purchases. |
| `checkoutKey` → `orders.checkout_key` | The browser generates this UUID before submitting. The database allows one order per key. The app uses it to look up retries and does not send it as Stripe’s idempotency key. |
| `orders.id`, `order_number` | The [database](../supabase/migrations/20260831010000_add_inventory_and_orders.sql) assigns an internal UUID and a numeric reference. The [Stripe integration](../be/src/payments/stripeCheckout.ts) sets `client_reference_id` to that UUID and writes it to `metadata.order_id` on both the session and the PaymentIntent. |
| `sessionId` → `stripe_checkout_session_id` | The Stripe `cs_…` ID links the order to its hosted checkout. The session URL opens that checkout. |
| `payment_intent` → `stripe_payment_intent_id` | Stripe’s [PaymentIntent](https://docs.stripe.com/api/payment_intents/object) (`pi_…`) tracks payment progress. An open-session decline leaves the order’s intent field empty. The database saves the intent when supplied on success, terminal failure or expiry. |
| `event.id`, `X-Request-Id` | A Stripe [event](https://docs.stripe.com/api/events/object) (`evt_…`) describes a change. The webhook logs its ID. Express uses a [request ID](../be/src/middleware/requestId.ts) to trace an individual HTTP request. |

Stripe can also show a [payment method](https://docs.stripe.com/api/payment_methods/object) (`pm_…`) and a [charge](https://docs.stripe.com/api/charges) (`ch_…`) for an individual attempt to collect money. The order stores neither ID. A retry can use the same PaymentIntent, and the app also allows a later successful intent to differ from the declined one.

### How to read the statuses together

Stripe’s [session status](https://docs.stripe.com/api/checkout/sessions/object) describes the hosted checkout. Its separate `payment_status` describes payment. The two right-hand status columns below come from the app’s [order record](../supabase/migrations/20261218132343_retry_checkout_payment.sql) after the corresponding update.

| Situation | Stripe `status` | Stripe `payment_status` | `orders.status` | `orders.payment_status` |
| --- | --- | --- | --- | --- |
| Order created before Stripe is linked | — | — | `pending` | `unpaid` |
| Hosted checkout opens | `open` | `unpaid` | `pending` | `pending` |
| Decline while checkout remains open | `open` | `unpaid` | `pending` | `failed` |
| Buyer finishes, payment still processing | `complete` | `unpaid` | Unchanged | Unchanged |
| Paid webhook applied | `complete` | `paid` | `confirmed` | `paid` |
| Fully discounted order, zero total verified | `complete` | `no_payment_required` | `confirmed` | `paid` |
| Session expires before payment | `expired` | `unpaid` | `cancelled` | `unpaid` or `failed` after a decline |
| Delayed payment fails | `complete` | `unpaid` | `cancelled` | `failed` |
| Customer orders on approved credit | — | — | `confirmed` | `unpaid` |

The [PaymentIntent lifecycle](https://docs.stripe.com/payments/paymentintents/lifecycle) has its own vocabulary. `requires_payment_method` means a method is needed, including after a decline. `requires_confirmation` awaits submission, `requires_action` can mean bank authentication, `processing` awaits an outcome and `requires_capture` means authorised funds await collection. `succeeded` and `canceled` are final states. The app handles the event `payment_intent.payment_failed` without copying a Stripe intent status into the order.

### What the return page sees

The [status endpoint](../be/src/services/checkout.ts) returns only `paid` and `closed`. It sets `paid` when the database payment status is `paid`, and `closed` when the order is `cancelled`. A missing order or a mismatch in buyer or Stripe session returns HTTP 404. A successful order normally returns `{ paid: true, closed: false }`. Both an open decline and a completed payment awaiting confirmation can return `{ paid: false, closed: false }`. Those two flags alone cannot tell the buyer whether the Stripe session can be reopened.

Later fulfilment stages are `processing`, `shipped` and `delivered`. The database also supports `partially_refunded` and `refunded` payment states. The [checkout webhook](../be/src/services/paymentEvents.ts) does not process refund events.
