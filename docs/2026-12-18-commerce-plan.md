# Commerce work plan for Friday, 18 December 2026

**Due Friday, 25 December 2026** · Milestone 3 covers the payment gateway. Milestone 4 covers inventory and credit customer invoices.

## Today’s work

**Goal by end of day** — Trace a test purchase from the cart to a saved order and verify what the buyer sees before and after payment confirmation. Use Stripe test mode and a local Supabase database.

The cart already starts a Stripe session with card and FPX enabled. The separate checkout page still runs a demo, and the success page assumes payment succeeded. The backend creates orders and handles checkout events, but the session route currently passes only items to the service.

| Priority | Task | Evidence to keep |
| --- | --- | --- |
| 1 | Run `npm --prefix be run test:run -- tests/checkout.test.ts tests/stripeWebhook.test.ts`. Check that the local migrations provide the order, stock, checkout code and invoice tables and the checkout webhook function. | Record the test results and any missing setup before changing code. |
| 2 | Connect the cart to the [checkout form](../src/pages/checkout-page.tsx). Pass selected items and validated contact and delivery details through the [checkout route](../be/src/routes/checkout.ts). Use the verified buyer ID when signed in and calculate prices from the catalogue. | Find one order with matching line items, customer details, MYR total and Stripe session ID in Supabase. |
| 3 | Make the return page read the buyer’s order status from the backend. Show pending until the [webhook](../be/src/routes/stripeWebhook.ts) confirms payment. Keep the cart available after cancellation or failure. | A delayed event shows pending, then paid. Opening the return URL alone cannot confirm an order. |
| 4 | Run a card purchase and an FPX purchase. Replay a successful event and check one failed or expired checkout. | Record test order numbers, expected and actual statuses, and any blockers. A replay leaves one order and the same total. |

If time runs short, finish one card purchase through confirmation first. Move any unverified FPX or failure cases to the start of 19 December.

## 3. Payment gateway · Due 25 December

| Done | Deliverable | Acceptance check |
| --- | --- | --- |
| [ ] | 3.1 Card and FPX payments | Both methods complete a test purchase in MYR. Failed, expired and pending attempts never show as paid. |
| [ ] | 3.2 Database orders | Staff can retrieve an order by number with buyer, delivery address, items, discounts, total, payment method, payment status and fulfilment status. Duplicate events do not duplicate orders. |
| [ ] | 3.3 New-order emails | The customer receives a confirmation and the vendor receives fulfilment details once per confirmed order, including accepted credit orders. Retrying a failed email does not resend the successful one. |
| [ ] | 3.4 Payment pages | On mobile and desktop, buyers can review totals, pay, see pending or confirmed status, and retry after cancellation or failure. Credit checkout shows the amount due and due date. |
| [ ] | 3.5 Stripe invoices and receipts | Staff can find the Stripe invoice for an order and the receipt for a completed payment. The customer can access the corresponding documents. |
| [ ] | 3.6 Admin dashboard | Authorised staff can adjust stock, inspect orders, update fulfilment and record courier, tracking number and delivery status. Non-admins cannot read or change these records through admin routes. |
| [ ] | 3.7 Discount and credit codes | A valid discount changes both the stored total and Stripe amount. An assigned credit code lets the verified buyer order on terms without immediate payment. Reject expired, inactive and wrong-buyer codes. |

## 4. Inventory and credit customer invoices · Due 25 December

| Done | Deliverable | Acceptance check |
| --- | --- | --- |
| [ ] | 4.1 Database inventory list | Each product shows on-hand, reserved and available quantities from `product_stocks`. Reserve stock at checkout, deduct it once on payment or credit approval, and release it on failure or expiry. Two buyers cannot both claim the last unit. |
| [ ] | 4.2 Stripe invoice tracking and overdue flags | Search by invoice number or credit customer to find the order, Stripe invoice, due date, outstanding balance and status. An open invoice with a positive balance becomes overdue after its due date. Payment in full or voiding clears the flag. |

## Schedule through delivery

| Date | Planned work |
| --- | --- |
| 19 Dec | Finish outstanding checkout checks. Implement stock reservations and releases for 4.1. Test two simultaneous purchases of the last unit. |
| 20 Dec | Add code entry and server validation for 3.7 using `checkout_codes`. Save the applied discount and agreed credit days on the order. Confirm credit orders as unpaid. |
| 21 Dec | Complete 3.5 and 4.2. Issue Stripe invoices, sync invoice numbers and balances to `order_invoices`, and use the existing `order_invoice_status.is_overdue` view. Verify receipts after payment. |
| 22 Dec | Implement 3.3 for paid and credit orders. Check both messages in test inboxes and replay a notification failure. |
| 23 Dec | Complete 3.6 using the [commerce operations guide](commerce-operations-guide.md). Include inventory adjustments, order and delivery updates, and an overdue invoice filter. |
| 24 Dec | Rehearse card, FPX, discounted and credit orders end to end. Compare database totals, stock, emails, Stripe documents and dashboard results. Test overdue, paid and void invoices and non-admin access. |
| 25 Dec | Recheck fixes against all nine acceptance checks. Record evidence and unresolved issues for handover. Mark only verified deliverables complete. |
