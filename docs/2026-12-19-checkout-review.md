# Checkout and payment review

**19 December 2026** · React, Express, Stripe Checkout and Supabase

> **Historical review.** This document describes the flow on 19 December. The current [checkout hook](../src/hooks/use-cart-checkout.ts) submits a server quote and selected items. The [payment status hook](../src/hooks/use-payment-status.ts) verifies payment before guest cart cleanup. See the [current implementation notes](../README.md#commerce-flow).

**Highest priority** — Verify payment before showing confirmation or removing items from the cart. The backend already records Stripe events against the order. The return page currently declares success as soon as it loads, even if the webhook is delayed, fails or never arrives.

The current implementation has three useful safeguards. Express calculates prices from the catalogue, the database checks each payment against its order, and a declined payment can be retried using the same open Stripe session.

## Current checkout flow

The active flow starts in the [cart](../src/pages/cart-page.tsx). The separate [checkout page](../src/pages/checkout-page.tsx) is still a demo.

```mermaid
flowchart TD
    A[Customer selects items and clicks Checkout] --> B[React saves the cart and checkout key]
    B --> C[Express checks products and catalogue prices]
    C --> D{Order found for this key?}
    D -->|No| E[Create order and order items]
    E --> F[Create Stripe session and save its ID]
    D -->|Yes| G{Same items and prices, open unpaid session?}
    G -->|Yes| H[Reuse the existing session URL]
    G -->|No| I[Stop and ask the customer to review checkout]
    F --> J[Stripe Checkout]
    H --> J
    J -->|Payment events| K[Express verifies the webhook]
    K --> L[Supabase updates the order]
    J -->|Browser redirect| M[React success or cancel page]
```

### 1. React remembers the checkout

The [retry helper](../src/lib/checkout-retry.ts) stores the cart, deselected products and a random checkout key in `sessionStorage`, scoped to the current user or guest. Reordering the same selected items keeps the key. Changing the selection or quantity generates a new one on the next checkout.

The cart sends the key and selected items to `POST /api/v1/stripe/create-checkout-session`. It also sends customer information when available, but the [Express route](../be/src/routes/checkout.ts) currently passes only the items and checkout key to the service.

| Identifier | Created by | Purpose |
| --- | --- | --- |
| `checkout_key` | React | Recognises a retry of the same checkout. A unique database constraint prevents two orders from sharing a non-null key. |
| `orders.id` | Supabase | Identifies the internal order and links it to Stripe metadata. |
| `stripe_checkout_session_id` | Stripe | Identifies the hosted checkout that the buyer can resume while it remains open. |
| `stripe_payment_intent_id` | Stripe | Identifies the payment associated with the order. An individual decline leaves this field unassigned so a later attempt can use a different intent. |

### 2. Express creates or resumes the order

The [order service](../be/src/repositories/orders.ts) looks up active products by name, rejects duplicate or ambiguous matches, and calculates totals from catalogue prices in minor currency units. For example, two products at RM150 each produce an order total of RM300 and a Stripe amount of 30,000 sen.

- **New checkout.** The service inserts an order and its line items. The order starts as `pending` with payment `unpaid`. The [checkout service](../be/src/services/checkout.ts) creates a Stripe session for card or FPX, includes the order ID in the session and payment metadata, saves the session ID and changes payment to `pending`. React opens the returned Stripe URL.
- **Existing checkout.** Express checks the order state, product IDs, quantities, prices and currency. It retrieves the original session from Stripe and verifies the order metadata, amount, currency and availability of an open, unpaid checkout URL. A match returns the same URL without inserting another order.
- **Closed or incompatible checkout.** Express returns HTTP 409. React forgets the saved key and displays an alert. A subsequent checkout can create another order. A temporary lookup error follows a separate error path and retains the key.
- **Session setup failure.** If creating or linking the session fails after the order exists, Express attempts to expire any session it created and marks the order cancelled with payment failed. This can happen before the customer attempts payment.

### 3. Stripe sends events and redirects the browser separately

The [webhook route](../be/src/routes/stripeWebhook.ts) receives a signed request at `POST /api/v1/stripe/webhook`. Express verifies the signature against the raw body, identifies the event and calls [apply_checkout_event](../supabase/migrations/20261218132343_retry_checkout_payment.sql). The function locks the order and checks the session ID, amount, currency and any previously recorded payment intent before applying the transition.

HTTP 200 acknowledges the event to Stripe. The route also acknowledges events that require no update, including an unpaid session completion. React never receives this response. Stripe separately redirects the browser to the configured success or cancel URL. [Stripe’s return-page guidance](https://docs.stripe.com/payments/checkout/custom-success-page?payment-ui=stripe-hosted) explains why payment confirmation must work even when the customer never returns.

## Payment outcomes

For a newly created order, `status` tracks fulfilment and `payment_status` tracks payment. A failed attempt can leave the order open for another attempt.

| Scenario | Event or action | Order status | Payment status | Can the buyer resume this session? |
| --- | --- | --- | --- | --- |
| Checkout opens | Stripe session linked | pending | pending | Yes |
| Payment declined while session is open | `payment_intent.payment_failed` | pending | failed | Yes |
| Customer returns to cart | Browser opens the cancel URL | Unchanged | Unchanged | Yes, if still open and unpaid |
| Payment or retry succeeds | `checkout.session.completed` with payment paid | confirmed | paid | No |
| Checkout completes before payment settles | `checkout.session.completed` with payment unpaid | Unchanged | Unchanged, usually pending | No |
| Delayed payment succeeds | `checkout.session.async_payment_succeeded` with payment paid | confirmed | paid | No |
| Delayed payment fails | `checkout.session.async_payment_failed` | cancelled | failed | No |
| Checkout expires without a decline | `checkout.session.expired` | cancelled | unpaid | No |
| Checkout expires after a recorded decline | `checkout.session.expired` | cancelled | failed | No |

**Example retry.** Order #18 starts with session `cs_abc`. Two declines leave the same row at `pending / failed`. A successful retry changes it to `confirmed / paid` with the same session ID. A late decline cannot undo that payment. A late paid event can restore an order cancelled for checkout expiry or payment failure, while preserving refunds and later fulfilment states.

**Where reuse ends.** The customer can retry directly in Stripe or return to the unchanged cart in the same tab. A separate browser session, cleared storage, changed selection or discarded key can lead to a new order. Stripe supplies a [hosted checkout URL](https://docs.stripe.com/api/checkout/sessions/object) only while the session is active.

## Customer experience today

| What the customer does | What the application does | Risk |
| --- | --- | --- |
| Opens the [success page](../src/pages/payment-success-page.tsx) | Shows “Payment successful” and calls `clearCart()` without checking the session ID. | A delayed payment, missing webhook or manually opened URL can produce a false confirmation. |
| Pays for part of the cart | The [cart context](../src/contexts/cart-context.tsx) clears every product and the saved checkout. | Unselected items disappear too. |
| Opens the [cancel page](../src/pages/payment-cancel-page.tsx) | Says no charge was made and offers a return to the cart. The page makes no database update. | The message makes a claim about payment without checking the order. |
| Returns after a decline | The original checkout can be resumed through the cart if still eligible. | The customer has no direct retry button or visible order status. |
| Reviews delivery costs | The cart says shipping will be calculated at checkout. | The active Stripe session creation does not configure shipping rates or delivery address collection. |

## Recommended changes

### 1. Verify payment on the return page

Add an Express endpoint such as `GET /api/v1/stripe/checkout-status`. Use the returned session ID to locate the order, verify the buyer’s access and return only the fields needed by the page. Use verified account ownership for signed-in customers and a secure, order-specific access mechanism for guests. Opening the page must never mark an order paid.

Use TanStack Query to check immediately and then every two seconds while confirmation is pending. After 30 seconds, offer a manual status check and support. A timeout alone should never trigger a failure message or another payment attempt.

| Verified state | Suggested customer message | Available actions |
| --- | --- | --- |
| Checking | “We’re confirming your payment. Please don’t pay again.” | Keep the cart intact. |
| Paid and confirmed | “Thank you. Your payment has been received.” Show the order number, amount and payment method when available. | View order, continue shopping. |
| Still processing | “We’re waiting for confirmation from your payment provider.” | Check status again, contact support. |
| Declined and resumable | “We couldn’t complete your payment. Your order has been saved.” | Retry payment, return to cart. |
| Closed or expired | “This checkout has ended. Review your cart before starting again.” | Review cart, check order history. |
| Missing or invalid session | “We couldn’t verify this checkout.” | Return to cart, contact support. Keep the cart intact. |

After verified payment, subtract only the purchased quantities. If the buyer selects A and B but leaves C in the cart, C should remain. Refreshing the confirmation page must not remove items a second time.

### 2. Connect orders to buyers and delivery details

- Associate signed-in orders with the server-verified Supabase user ID. Support guest access without exposing another buyer’s order.
- Store the delivery and contact details for that purchase in `customer_order_details`. Show shipping charges and the final total before payment.
- Provide order history, a resume action for eligible orders and confirmation emails sent once per confirmed order.
- Replace generic browser alerts with inline messages that explain whether the customer should retry, wait or review their cart.

### 3. Reserve stock before collecting payment

The current product lookup checks whether a product is active. It does not check or reserve available units. Two customers could pay for the last unit.

| Stage | Recommended action in `product_stocks` |
| --- | --- |
| Checkout created | Check availability and reserve the selected quantities in one transaction. |
| Retryable decline | Keep the reservation for a bounded retry window aligned with session expiry. |
| Payment confirmed | Deduct stock and release the matching reservation exactly once. |
| Expiry or terminal failure | Release the reservation exactly once. |

Define how staff should handle a late successful payment after a reservation has been released. Test two customers checking out the last unit concurrently.

### 4. Preserve payment history and prevent duplicate processing

- Create the order and line items atomically. The current implementation inserts them separately and attempts cleanup if the second insert fails.
- Use a stable [Stripe idempotency key](https://docs.stripe.com/api/idempotent_requests) when retrying the same session creation request after a network error. Recover interrupted checkouts that have an order but no linked session.
- Record processed Stripe event IDs with a unique constraint. Make stock updates, confirmation emails and other downstream actions safe when a webhook is delivered again.
- Keep an `order_payment_attempts` history with the order ID, Stripe event, session and intent IDs, outcome, failure code, amount, currency and timestamp. Keep the latest payment state on `orders`. Exclude card details and credentials.
- Reconcile orders that remain pending unexpectedly against Stripe. Flag discrepancies for review before asking a customer to pay again.

## Suggested delivery order

| Priority | Work | Acceptance check |
| --- | --- | --- |
| Critical | Verified status endpoint and return pages | A delayed webhook shows processing, then confirmed. A direct visit to the success URL cannot confirm an order. |
| Critical | Cart preservation and retry | A decline followed by a successful retry uses one order and one open session. Unpurchased items remain. |
| Critical | Buyer identity, address and shipping | The buyer sees the final total and can access only their own order. Staff can retrieve the delivery details. |
| Critical | Stock reservations | Two buyers cannot purchase the last unit. A duplicate event cannot deduct stock twice. |
| High | Payment history, recovery and reconciliation | Staff can explain repeated declines, recover interrupted checkouts and identify missing payment updates. |
| High | Order history and notifications | Buyers can resume eligible checkouts and receive one confirmation per order. |
| Medium | Fulfilment and tracking | Buyers can view delivery progress independently of payment status. |

See the [commerce work plan](2026-12-18-commerce-plan.md) for milestone checks and the [commerce operations guide](commerce-operations-guide.md) for staff workflows.
