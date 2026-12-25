# Commerce acceptance tests

**19 December 2026** · Stripe test mode, local Supabase and the React storefront

Start with **PAY-03 through PAY-06** to check the payment retry requirement. A declined attempt must set `payment_status` to `failed` on the existing order. A retry of the unchanged checkout must keep the same order and Stripe Checkout Session while that session is open. On success, that row becomes `confirmed / paid`.

## Requirements and coverage

The [commerce plan](2026-12-18-commerce-plan.md) defines milestones 3 and 4. The [checkout review](2026-12-19-checkout-review.md) describes the flow, known gaps and proposed improvements. The [operations guide](commerce-operations-guide.md) describes staff workflows. The cases below give expected outcomes. A case in this document does not imply the feature has shipped or passed.

| Requirement | Cases to run | Evidence for acceptance |
| --- | --- | --- |
| Same order and session on retry | CART-02–06, PAY-03–08, EVT-01–05 | Compare identifiers and row counts before decline, after decline and after successful retry. |
| 3.1 Card and FPX in MYR | PAY-01–15, EVT-01–14 | Stripe test result, webhook response, order state and what the buyer saw. |
| 3.2 Orders and line items | CART-01–12, ORD-01–05, EVT-01–14 | One retrievable order with correct customer, delivery, payment and item records. |
| 3.3 Customer and vendor emails | MAIL-01–06 | Test inbox counts, contents and delivery outcomes per recipient. |
| 3.4 Payment pages | PAGE-01–10, PAY-01–15, CODE-05 | Mobile and desktop observations for each payment path. |
| 3.5 Invoices and receipts | DOC-01–05 | Compare the buyer and staff documents with the paid order. |
| 3.6 Admin dashboard | ADM-01–07 | Authorised updates persist. Unauthorised reads and writes fail. |
| 3.7 Discounts and credit terms | CODE-01–10 | Applied code, saved terms, agreed amount and any Stripe charge. |
| 4.1 Inventory | STOCK-01–09 | Before and after stock counts, including two buyers competing for the last unit. |
| 4.2 Invoice tracking and overdue flags | INV-01–09 | Search results, remaining balance, due date and overdue flag. |
| [Non-functional requirements](#non-functional-requirements-and-test-cases) | SEC, PRIV, PERF, REL, ACC, COMP and OPS | Check security, privacy, performance, recovery, accessibility, browser compatibility and operational evidence across milestones. |

### How to run and record results

1. Use a local database with the repository migrations and the same Stripe test account for the backend and CLI. Follow the [local checkout setup](../README.md#testing-stripe-checkout-locally). Use test inboxes and fictitious buyer details.
2. Start the frontend, backend and listener in separate terminals with `npm run dev`, `npm --prefix be run dev` and `npm --prefix be run stripe:listen`. Check that the listener targets `POST /api/v1/stripe/webhook`. Keep signing secrets out of screenshots and logs.
3. Start each independent case with fresh test data. Keep the same browser tab and order for a retry sequence. Use separate browser profiles for two buyers. Run customer-facing cases on mobile and desktop. Record actual viewport widths.
4. Capture the starting order count and stock levels. After each action compare the page, Stripe test record, Express response and database. HTTP 200 alone is insufficient because the route also acknowledges ignored events.
5. Record one result per case and variant in the run log at the end. Use **Not run**, **Pass**, **Fail** or **Blocked**. If a feature is unavailable, identify the missing prerequisite. If an implemented flow behaves incorrectly, record the observed failure.

### Example fixtures

| Fixture | Values for this run |
| --- | --- |
| Basket | Product A at RM150 × 2 selected, product B at RM50 × 1 unselected. Use zero delivery fees and no discounts unless specified. Expect RM300 or 30,000 sen. |
| Buyers | Signed-in buyer A, signed-in buyer B, guest, authorised staff and an ordinary non-admin account. |
| Codes | Active 10% referral, active 30-day credit assigned to A, plus inactive, expired and unknown examples. |
| Stock | Start with 5 on hand and 0 reserved for A. Use 1 on hand for the concurrency test. |
| Invoices | Open invoice for RM300 with due dates in the past, present and future. Prepare paid, void, draft and uncollectible variants. |

Use equivalent catalogue products and recalculate the expected values if these fixtures differ. These amounts, terms and quantities are test examples.

### Identify the same checkout

| Field | What to compare |
| --- | --- |
| `orders.id` and `order_number` | Both stay the same throughout a retry. Count rows as well as checking the latest row. |
| `checkout_key` | The browser reuses this UUID for the same selected products and quantities. One non-null key identifies at most one order. |
| `stripe_checkout_session_id` | The original Stripe Checkout Session ID must survive a retry. Compare the ID even if the displayed URL changes. |
| `stripe_payment_intent_id` | A first decline leaves the order unbound to the failed intent. Save the successful intent on payment. A successful retry may use a different intent. |

In the tables, a pair such as `pending / failed` means `orders.status / orders.payment_status`. Check `cancellation_reason` separately.

## Cart and checkout creation

| ID | Action | Expected result |
| --- | --- | --- |
| CART-01 | Select only A, click Checkout once and inspect the order before paying. | One order, one line for 2 × A, RM300 total and one session for 30,000 sen in MYR. B is excluded. The linked order is `pending / pending`. |
| CART-02 | Return from Stripe, reload the same tab and reopen the cart. | Quantities and deselections are restored. Checkout sends the original key. |
| CART-03 | Reorder the same selected items without changing quantities. | Same key, same order and same open session. No extra lines. |
| CART-04 | Change a selected quantity, then separately change which product is selected. | Each changed selection gets a new key. The old order and session retain their original items and amount. |
| CART-05 | Submit the original key with a different product at the same total. Repeat after changing a saved product’s catalogue price. | HTTP 409. No original session URL is returned. No replacement order is inserted by this request. |
| CART-06 | Submit the same key concurrently from two requests, then retry once creation finishes. | At most one order and one linked Stripe session. The later retry resumes it. Record any temporary creation error. |
| CART-07 | Start in buyer A’s account, then check the saved checkout under buyer B and as a guest. | Neither identity restores A’s saved key or receives A’s checkout details. |
| CART-08 | Send a positive client price of RM1 for A while the catalogue still says RM150. | Server uses RM150 per unit. Database and Stripe agree on 30,000 sen. |
| CART-09 | Submit an empty selection, blank product name, malformed key, zero or fractional quantity and quantity 1,000 separately. | Invalid input is rejected before order or session creation. The UI prevents an empty checkout. |
| CART-10 | Try a missing product, inactive product, duplicate name in the request and ambiguous catalogue match separately. | No charge, session or incomplete order. The buyer can correct the cart. |
| CART-11 | Make the initial order insert fail. Repeat with a line-item insert failure using a local test double. | No Stripe session is created. No incomplete order remains after cleanup. |
| CART-12 | Simulate Stripe session creation failure, a missing session URL and a database link failure separately. | No unusable URL reaches the buyer. An existing unlinked session is expired where possible. The created order becomes `cancelled / failed` with `payment_failed`. |

## Payment success, failure and retry

Run PAY-03, PAY-04, PAY-05 and PAY-06 as one sequence. For the other cases use a new order unless the case specifies an earlier state.

| ID | Action | Expected result |
| --- | --- | --- |
| PAY-01 | Complete a successful card payment for RM300. | One `confirmed / paid` order. Saved intent matches Stripe. Session and total are unchanged. |
| PAY-02 | Complete an FPX test payment and return from the bank flow. | One `confirmed / paid` order after confirmation. Verify MYR, total, FPX method and the buyer’s confirmation. |
| PAY-03 | Start checkout, record the identifiers, then decline a payment while the session remains open. | `payment_intent.payment_failed` resolves to the original session. One row becomes `pending / failed`. Intent and cancellation reason remain null. |
| PAY-04 | Decline a second attempt in the same hosted checkout. | Same order, key and session. Still `pending / failed`. No second order, charge, stock deduction or confirmation email. |
| PAY-05 | Use Stripe’s return link, return to the unchanged cart and click Checkout again. | Express returns the original open session. No new order, line items or session. Reopening alone leaves the previous failure recorded. |
| PAY-06 | Pay successfully in the resumed session. | Original order becomes `confirmed / paid`. Store the successful intent. Keep the original key and session. Exactly one successful payment and one set of fulfilment effects. |
| PAY-07 | Leave Stripe using the cancel link before attempting payment. | Browser shows the cancel page. The redirect alone does not cancel the database row. The unchanged cart can resume the open session. |
| PAY-08 | Simulate a temporary Stripe retrieval error on retry. Restore connectivity and retry. | First request neither creates a replacement nor cancels the original. The next request uses the same key and session if still open. |
| PAY-09 | Abandon an open session without a decline and deliver `checkout.session.expired`. | `cancelled / unpaid`, reason `checkout_expired`. No confirmation or receipt. |
| PAY-10 | Decline first, then expire the session. | `cancelled / failed`, reason `checkout_expired`. Preserve the failed payment outcome. |
| PAY-11 | Attempt to resume an expired session, then separately a completed one. | HTTP 409 with no replacement session or order on that request. The user must review the checkout before starting again. |
| PAY-12 | Deliver `checkout.session.completed` with payment unpaid. | Acknowledge the event without confirming payment. The order remains unchanged. The buyer sees a pending state. |
| PAY-13 | After PAY-12, deliver `checkout.session.async_payment_succeeded` with payment paid. | Original order becomes `confirmed / paid` once, with the successful payment intent. |
| PAY-14 | Repeat PAY-12 on a fresh order, then deliver `checkout.session.async_payment_failed`. | `cancelled / failed`, reason `payment_failed`. Record the terminal intent. No paid confirmation. |
| PAY-15 | Complete payment and close the browser before the redirect. | Webhook alone confirms the order. The buyer does not need to reopen the success page for processing to finish. |

## Webhooks, retries and database validation

Use signed sandbox fixtures or the existing isolated tests. For rejection cases compare the entire order before and after. No rejected request may change payment, fulfilment, identifiers or totals.

| ID | Action | Expected result |
| --- | --- | --- |
| EVT-01 | Deliver a valid paid event twice, then concurrently. | One order and one successful payment outcome. No duplicate fulfilment, email, stock deduction or invoice. |
| EVT-02 | Deliver a stale decline, terminal failure and expiry separately after payment. | The order stays `confirmed / paid`. No cancellation reason is added. |
| EVT-03 | Replay a paid event after shipping and after delivery. | Preserve the current fulfilment status and tracking information. |
| EVT-04 | Replay payment after a partial refund and after a full refund. | Preserve `partially_refunded` or `refunded` respectively and the current order status. |
| EVT-05 | Deliver matching late payment after automatic cancellation for expiry or terminal failure. Repeat with a manual cancellation. | Automatic cancellation can return to `confirmed / paid` with the reason cleared. Manual cancellation stays cancelled even if payment is recorded. Flag the latter for staff review. |
| EVT-06 | Omit the signature and then submit an invalid signature. | HTTP 400 in both cases. No RPC call. |
| EVT-07 | Run the handler without a webhook signing secret in an isolated test. | HTTP 503. No order mutation. |
| EVT-08 | Send an unrelated event or a failed intent without order metadata. | HTTP 200 with no order update. |
| EVT-09 | Omit the order ID, session ID, amount or currency from a paid session fixture, one at a time. | Reject missing required checkout details without confirming the order. Use a null amount for the missing-amount case. |
| EVT-10 | Call the RPC with an unknown order, incorrect session or conflicting non-null intent separately. | Each call fails and leaves the original row unchanged. |
| EVT-11 | Send an amount one sen below the stored total, then the correct amount in a different currency. | Both are rejected. Neither attempt can mark the order paid. |
| EVT-12 | Try to apply an event as anonymous and authenticated database roles. Repeat a valid call as the service role. | Both browser roles are denied. Only the authorised backend call applies the valid transition. |
| EVT-13 | Simulate an RPC error, restore service and redeliver the event. | Express returns HTTP 500 on error and 200 after recovery. Exactly one successful transition. |
| EVT-14 | Return a different order, intent, amount or currency when resolving an open session for a failed intent. Repeat with an already paid session. | A mismatch cannot apply the decline. A completed paid session ignores the stale decline. |

## Customer pages and saved orders

The [current success page](../src/pages/payment-success-page.tsx) clears the entire cart when it loads. It does not yet read verified payment status. PAGE-02 through PAGE-06 are especially important regression checks. The [separate checkout form](../src/pages/checkout-page.tsx) is still a demo. Test the real cart flow and record missing features as gaps.

| ID | Action | Expected result |
| --- | --- | --- |
| PAGE-01 | Review the basket, contact details, delivery address, discounts, shipping and total before paying. | Selected items and final MYR total agree with the order and Stripe. Required details are validated before submission. |
| PAGE-02 | Load the success page before webhook delivery, then deliver the paid event. | Show pending first. Show paid only after backend verification. No second payment request. |
| PAGE-03 | Open the return URL without a session, with an invalid ID and with another buyer’s session. | No false confirmation, order disclosure, cart clearing or payment mutation. |
| PAGE-04 | Leave confirmation pending or make the status lookup unavailable. | Explain that verification is incomplete. Preserve the cart. Offer a safe way to check again without submitting another payment. |
| PAGE-05 | Pay for A while leaving B unselected. | Remove only purchased quantities after verified payment. B stays available in the cart. |
| PAGE-06 | Refresh or revisit the confirmation after adding new items. | No duplicate payment, notification or cart removal. Newly added items remain. |
| PAGE-07 | Cancel or decline, then return to the cart. | Original selections and quantities are retained. A retry is available for an eligible open checkout. |
| PAGE-08 | Return after terminal failure or expiry. | Explain the outcome without displaying success. Offer a way to review the cart before another checkout. |
| PAGE-09 | Complete payment and inspect the confirmation. Compare it with the buyer’s order. | The correct buyer sees the confirmed order number, amount and payment method. No other buyer’s details appear. |
| PAGE-10 | Repeat review, payment, pending, success, failure and retry on mobile and desktop. Use keyboard navigation on desktop. | Controls are reachable, labels and errors are readable, and totals and primary actions remain visible without clipping. |
| ORD-01 | Sign in as A and place an order with a test delivery address. Look up the order by number as staff. | Saved customer ID matches the verified buyer. Contact and address match the purchase. |
| ORD-02 | Change the submitted customer identifier while authenticated as A. | The backend does not attribute the order to B or grant access to B’s terms. |
| ORD-03 | Inspect a multi-product order after confirmation. | One entry per selected product with correct name, unit price, quantity and line total. Subtotal plus shipping less discounts equals grand total. |
| ORD-04 | Change the product price or buyer address after purchase. Reopen the original order. | Historical item prices, purchase address and total are unchanged. |
| ORD-05 | Look up separate card, FPX and credit orders by number. | Staff can distinguish payment method, payment status and fulfilment status, including a confirmed but unpaid credit order. |

## Discounts and credit terms

Use the [checkout code rules](../supabase/migrations/20261213090000_add_checkout_codes.sql). The schema calls a discount code a `referral` code. Exercise both the customer form and the backend validation for each rejection.

| ID | Action | Expected result |
| --- | --- | --- |
| CODE-01 | Apply the active 10% referral code to RM300. | Show and save RM30 discount, RM270 total and the applied code. Stripe requests 27,000 sen. |
| CODE-02 | Enter an unknown, expired and inactive code in separate runs. | Explain the rejection. No unauthorised discount or credit terms are granted. |
| CODE-03 | Change the discount amount in the submitted request. | The stored total and Stripe amount follow the server’s code rules. |
| CODE-04 | Apply a valid referral, then let it expire before the payment event arrives. | The already agreed order amount remains valid. The matching payment can still be recorded. |
| CODE-05 | Sign in as A, apply A’s active 30-day credit code and accept the order. | Show the amount and due date. Save the buyer, code and 30 days. Order is `confirmed / unpaid` with method `credit`. No immediate card or FPX charge. |
| CODE-06 | Try A’s assigned credit code as B and as a guest. | No credit order is approved for either identity. |
| CODE-07 | Repeat with inactive and expired credit codes assigned to A. | Both are rejected even though the buyer matches. |
| CODE-08 | Try to obtain credit using a referral code or by submitting the credit method without a credit code. | Both are rejected. No confirmed credit order is created. |
| CODE-09 | Change the buyer or agreed terms on an accepted credit order. Edit the original code separately. | The order keeps its original buyer and terms. Editing the code does not rewrite the accepted order. |
| CODE-10 | Pay a credit invoice in full after fulfilment has started. | Balance reaches zero. Payment becomes paid. Fulfilment progress remains intact. Stock and confirmation emails are not repeated. |

## Inventory and reservations

Check `product_stocks` and the staff view. The numbers below are **on hand / reserved / available**. Start each case at **5 / 0 / 5** unless stated otherwise.

| ID | Action | Expected result |
| --- | --- | --- |
| STOCK-01 | Open the inventory list and compare each product with its stock record. | All products are identifiable. Available equals on hand minus reserved. |
| STOCK-02 | Start checkout for two units of A. | Counts become **5 / 2 / 3**. Other products are unchanged. |
| STOCK-03 | Pay for those two units, then replay the payment event. | Counts become **3 / 0 / 3** and stay there after replay. |
| STOCK-04 | Approve credit for two units. Pay the invoice later. | Counts become **3 / 0 / 3** on approval. Settlement causes no second deduction. |
| STOCK-05 | Trigger terminal failure and then redeliver the failure. Repeat with expiry. | Release the reservation exactly once. Counts return to **5 / 0 / 5**. |
| STOCK-06 | Decline while the session stays open, retry twice and succeed. | No duplicate reservation or deduction. Under the proposed hold policy below, counts remain **5 / 2 / 3** until success, then **3 / 0 / 3**. |
| STOCK-07 | Request six units with only five available. Repeat for an item with zero available. | No oversell or paid order for unavailable quantities. The buyer can adjust the cart. |
| STOCK-08 | Set one unit available. Have buyers A and B request it simultaneously in separate profiles. | Only one buyer can reserve and purchase it. After payment counts are **0 / 0 / 0**. The other buyer receives an availability message. |
| STOCK-09 | Deliver a late success after an expired reservation has been released and another buyer has claimed the stock. | Record payment accurately. Never create negative stock or fulfil the same unit twice. Flag any shortage for staff resolution. |

**Decision to confirm for STOCK-06.** The commerce plan requires release on failure or expiry. The checkout review proposes holding stock during a retryable decline. These cases assume release on terminal failure or expiry and a bounded hold while Checkout stays open. If every decline must release stock, verify that a retry reacquires it before accepting payment.

## Emails, invoices and receipts

| ID | Action | Expected result |
| --- | --- | --- |
| MAIL-01 | Confirm a card order, then repeat with FPX. | One buyer confirmation and one vendor fulfilment message per order. Order number, selected items and total match. |
| MAIL-02 | Confirm a credit order without immediate payment. | Both recipients receive one appropriate message. The buyer sees the outstanding amount and due date without a paid claim. |
| MAIL-03 | Leave payment pending, then test a decline, cancellation and expiry independently. | No paid confirmation or vendor fulfilment message for an unconfirmed order. |
| MAIL-04 | Replay a successful webhook and refresh the return page. | Each recipient still has one message for the order. |
| MAIL-05 | Fail delivery to the buyer only, then retry delivery. | Buyer receives the missing message once. Vendor receives no duplicate. |
| MAIL-06 | Fail delivery to the vendor only, then retry delivery. | Vendor receives the missing message once. Buyer receives no duplicate. |
| DOC-01 | Complete a card payment and an FPX payment. Locate each invoice and receipt as staff. | Correct order, invoice number, payment, amount and currency. Each document belongs to the intended buyer. |
| DOC-02 | Open the invoice and receipt as the paying customer. | Both documents are accessible and agree with the order. |
| DOC-03 | Inspect a confirmed but unpaid credit order. Pay it and inspect again. | Invoice shows the due date and outstanding amount before settlement. A payment receipt is available after payment. |
| DOC-04 | Attempt to open A’s documents as B or without valid access. | No private document or customer details are exposed. |
| DOC-05 | Redeliver the invoice or payment event. | No duplicate invoice or receipt for the same transaction. The original invoice remains linked to its order. |

## Invoice tracking and overdue flags

Compare Stripe test records with `order_invoices`, the [order_invoice_status view](../supabase/migrations/20260831010000_add_inventory_and_orders.sql) and the staff filter. Use a controlled reference time for the exact due-date boundary.

| ID | Action | Expected result |
| --- | --- | --- |
| INV-01 | Search by invoice number and then by credit customer. | Find the correct order, Stripe invoice, due date, remaining balance and status. |
| INV-02 | Inspect an open invoice with 30,000 sen outstanding and a future due date. | Staff sees RM300.00 and `is_overdue = false`. |
| INV-03 | Compare the due instant with the first instant after it for an open positive balance. | At equality the flag is false. After the due instant it becomes true. |
| INV-04 | Apply RM100 against an overdue RM300 invoice. | Remaining balance is 20,000 sen, displayed as RM200.00. The open invoice remains overdue. |
| INV-05 | Settle the remaining balance in full. | Zero outstanding, paid status and no overdue flag. |
| INV-06 | Void an overdue invoice. | Status becomes void and the overdue flag clears. Voiding alone does not record a payment. |
| INV-07 | Inspect open invoices with no due date and with zero remaining balance separately. | Neither appears as overdue. |
| INV-08 | Give draft and uncollectible invoices past due dates and positive balances. | Neither is marked overdue under the current view. |
| INV-09 | Filter for overdue invoices and compare against the view after settlement and voiding. | Only open, past-due invoices with a positive balance appear. Cleared entries disappear. |

## Admin dashboard and fulfilment

| ID | Action | Expected result |
| --- | --- | --- |
| ADM-01 | As authorised staff, receive stock and record a correction. Reload the inventory list. | On-hand and available counts reflect the changes. Existing reservations remain consistent. |
| ADM-02 | Attempt a correction that would reduce on-hand stock below reserved stock. | Reject the invalid adjustment. Existing counts remain intact. |
| ADM-03 | Find an order by number, then inspect buyer, address, items, discount, total, payment and fulfilment fields. | Details match the saved order and the relevant payment or credit record. |
| ADM-04 | Move a paid order through processing, shipped and delivered. Save courier and tracking number, then reload. | Fulfilment and delivery data persist. Payment remains paid. |
| ADM-05 | Fulfil an approved credit order before it is settled. | Staff can record delivery progress without incorrectly marking the invoice paid. |
| ADM-06 | As a non-admin, attempt direct reads and updates on inventory, order, delivery and invoice routes. | Access is denied, no private data is returned and no rows change. |
| ADM-07 | Repeat the protected reads and updates signed out. | Authentication is required for every protected operation, including direct API requests. |

## Additional checks from the checkout review

These are proposed improvements. Track them separately from the nine milestone acceptance checks. The same applies to the suggested handling of unselected items, status timeouts and late stock shortages in PAGE-04–06 and STOCK-09.

| ID | Action | Expected result if implemented |
| --- | --- | --- |
| REC-01 | Interrupt the response after Stripe accepts session creation. Retry the same request. | The backend recovers the original session using a stable idempotency key. No orphaned second session. |
| REC-02 | Stop processing after inserting the order but before linking a Stripe session. Restart and retry. | The incomplete order is recovered or explicitly resolved. The buyer cannot remain stuck indefinitely. |
| REC-03 | Deliver two different declines, replay the second event, then complete payment. | Attempt history shows two distinct declines and one success. The replay creates no duplicate history. No card data or secrets are stored. |
| REC-04 | Withhold a paid webhook, run reconciliation, then redeliver the original event. | The mismatch is found and resolved once. The customer is never prompted to pay a second time. |
| REC-05 | Sign in on another device and open an eligible unpaid order from order history. | Only the verified buyer can resume the matching active session. A different account cannot access it. |
| REC-06 | Check the pending page during slow confirmation. Use the proposed two-second polling interval and 30-second waiting period if adopted. | Automatic checks stop at the limit. Manual recheck and support remain available. A timeout alone never means payment failed. |
| REC-07 | Review retry, price-change and expiry messages with a keyboard and a screen reader. | Each message explains what happened and offers a reachable next action. No automatic resubmission. |

## Non-functional requirements and test cases

**Start with security and privacy.** Run SEC-01–12 and PRIV-01–05 alongside EVT-06–14, ORD-02, DOC-04 and ADM-06–07. Those earlier cases cover payment validation, ownership and admin permissions. The cases below check that the same protections hold across the browser, Express and Supabase.

These are proposed acceptance criteria for the commerce flows. Existing access restrictions still apply. The numerical performance targets and browser matrix are starting points for discussion. Record measurements even when a target has yet to be agreed. All new cases start as **Not run**.

| Area | Cases | Evidence to retain |
| --- | --- | --- |
| Security | SEC-01–12 | Role, operation, expected and actual response, and a before-and-after count of affected records. |
| Privacy | PRIV-01–05 | Redacted field names, storage locations and whether synthetic markers appeared. |
| Performance and capacity | PERF-01–05 | Build, environment, sample size, concurrency, timing percentiles, error counts and totals. |
| Reliability and recovery | REL-01–06 | Failure timeline, recovery time, order state and counts of side effects. |
| Accessibility | ACC-01–06 | Viewport, zoom, input device, assistive technology and observed behaviour. |
| Browser compatibility | COMP-01–03 | Browser and OS versions, device, viewport and checkout outcome. |
| Monitoring and audit | OPS-01–03 | Redacted request references, alert times and audit records. |

Use synthetic accounts, payments and personal details in an isolated test environment. Run load and failure simulations against local services with Stripe, email and bank integrations stubbed. Use a disposable database for restore tests. Record missing controls or environments as blockers, and record any observed breach of an expected protection as a failure. Never attach raw tokens, webhook payloads, payment links or personal data to the run log.

### Security

Use the [project authentication and authorisation design](authentication-and-authorization.md) and [OWASP authorisation guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) to define the allowed actions for each test identity. For each access check, establish that an authorised request works first. Confirm the denial at the API or database boundary even when the UI hides the control.

| ID | Action | Expected result |
| --- | --- | --- |
| SEC-01 | Call a protected order or admin operation with a valid session, then with missing and expired access credentials in an isolated integration test. | The valid identity gets only its permitted result. Missing or expired credentials disclose no private data and cause no write. |
| SEC-02 | Open an admin order as authorised staff. Revoke the test account’s permission and repeat the read and fulfilment update from the open page. | The next protected requests are denied. The order and tracking details stay unchanged. |
| SEC-03 | Create an order as A. Use B’s test account to request A’s order status, saved address, invoice and receipt individually. | Only A and specifically authorised staff can access the records. Denials reveal no buyer details, amounts or document URLs. |
| SEC-04 | In a local test, pair A’s saved checkout reference with B’s signed-in session. Repeat with an unrelated guest session and a matching basket. | Neither request receives A’s hosted payment URL or modifies A’s checkout. A’s own eligible retry still works. |
| SEC-05 | Submit a normal buyer checkout fixture containing extra server-managed fields for payment status, fulfilment, credit terms and discount total. | The server rejects or ignores unauthorised fields. It derives prices, entitlement and payment state from trusted records and verified events. |
| SEC-06 | Test database permissions for anonymous, buyer A, buyer B and backend roles on orders, line items, delivery details, invoice records and checkout codes. Include reads and writes. | Grants and row-level security enforce the intended permissions. Browser roles cannot mark orders paid, list private codes or read another buyer’s data. Authorised backend operations succeed. |
| SEC-07 | Submit a signed sandbox event through the complete Express middleware chain. Test a second fixture whose body differs from the signed bytes. | The original valid event reaches the handler. The changed body fails signature verification with HTTP 400 and no database mutation. |
| SEC-08 | Use a local signed event fixture with a timestamp older than the configured tolerance. Then deliver a freshly signed retry of an already processed event. | The stale signature is rejected. The valid retry is acknowledged without duplicating payment, inventory, emails or invoice effects. |
| SEC-09 | Use a synthetic delivery name and order note containing literal markup and punctuation. Inspect storefront, staff page and test email rendering. | User-entered text remains text. It cannot introduce active content, links or additional controls. |
| SEC-10 | In an isolated API test, set a small request quota. Submit requests up to the limit, one beyond it, then one after the window resets. Repeat with a second buyer. | Excess checkout requests receive HTTP 429 before order creation. A separate buyer retains their own quota. Normal access recovers after the window and valid webhook processing continues. |
| SEC-11 | Inspect a test production build, its public configuration, browser requests and client-visible error responses using synthetic secret markers. | No Stripe secret key, webhook signing secret, Supabase service credential or email-provider secret reaches the browser. Public configuration remains usable. |
| SEC-12 | In an HTTPS test deployment, inspect sign-in, checkout, return and document links. Check the configured destinations and test a disallowed return destination using a local fixture. | Private traffic stays on HTTPS. Redirects use approved application or provider destinations. A caller cannot redirect the buyer to an unapproved host. |

For SEC-07 and SEC-08, follow [Stripe’s webhook verification guidance](https://docs.stripe.com/webhooks). For SEC-10, verify the effective [router configuration](../be/src/routes/index.ts) as well as the [limiter definition](../be/src/middleware/rateLimiting.ts). The API router currently comments out the limiter registration.

### Privacy and data handling

Use unique fictitious markers in the test buyer’s email, address and private reference fields. Check each destination against its purpose using the [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html). The [request logger](../be/src/middleware/requestLogger.ts) currently records `req.originalUrl`, so include query strings in the review.

| ID | Action | Expected result |
| --- | --- | --- |
| PRIV-01 | Exercise a checkout, a return URL, a failed webhook and a database error with synthetic markers. Inspect request logs, exception logs and analytics. | No sensitive query values, credentials, signatures, full addresses, card details or raw payloads appear. A safe request reference remains available for support. |
| PRIV-02 | Inspect the saved checkout after a decline, successful purchase and account switch in one browser profile. | The retry snapshot holds only the required cart and retry fields. Success removes the completed snapshot. The next account cannot see or resume the previous buyer’s checkout. |
| PRIV-03 | Open order and invoice pages as A, sign out, then use Back and sign in as B. Inspect cached views and new responses. | A’s personal data and documents do not reappear. B sees only B’s permitted records. Shared caches cannot serve A’s private response. |
| PRIV-04 | Compare the buyer confirmation, vendor email, staff order view and any enabled export for the same order. | Each destination receives only the fields needed for its purpose. No secret, private checkout link or other buyer’s data appears. |
| PRIV-05 | With a short test retention period, run the configured cleanup job on expired and current test records. Include a record designated for retention. | Expired eligible records are removed or anonymised. Current and explicitly retained records remain intact. Record a blocker if no retention policy or cleanup process exists. |

### Performance and capacity

**Proposed measurement method.** Use a production build, fixed test hardware and seeded local data. Record the build, dataset size and simulated provider latency. Warm up with 10 requests, then measure 100 requests per API operation at five concurrent clients unless a row specifies otherwise. Measure elapsed time from request start to final response. Report the median, 95th percentile (p95), timeouts and failed requests separately. For 100 observations, p95 is the 95th fastest response. A fast error response cannot count as a successful checkout.

| ID | Action | Proposed acceptance target |
| --- | --- | --- |
| PERF-01 | Measure first checkout creation with unique keys, then resume the same open sessions. Use a fixed 100 ms Stripe stub response. | p95 at most 2 seconds for creation and 1 second for resume. All expected requests succeed. Each key still maps to one order and session. |
| PERF-02 | Measure authorised status reads for a mix of pending, failed and paid orders. | p95 at most 500 ms. Every status agrees with its order and no status read changes payment state. |
| PERF-03 | Deliver 100 valid test webhook requests across 50 orders, including one replay per order. | p95 acknowledgement at most 2 seconds. All deliveries are acknowledged and exactly 50 orders are confirmed once. |
| PERF-04 | Seed 10,000 test orders with linked invoices. Measure order-number search, customer search and the overdue filter separately. | p95 at most 1 second per query. Pages contain the expected records with no missing or repeated results across page boundaries. |
| PERF-05 | Run 20 concurrent local shoppers for five minutes with a fixed mix of checkout, retry and status checks. Give each shopper independent fixtures. | Fewer than 1% unexpected errors, zero duplicate paid orders, zero oversold units and no cross-buyer responses. Record p95 per operation and compare with the baseline. |

### Reliability and recovery

| ID | Action | Expected result |
| --- | --- | --- |
| REL-01 | Simulate a lost checkout response after Stripe accepts the request. Repeat the same logical checkout after connectivity returns. | The buyer recovers the original open session or sees a safe recovery state. No second payable session or order is created. |
| REL-02 | Interrupt the database during webhook processing. Restore it and redeliver the same event. | No partial payment transition survives. The buyer sees no false success. Recovery confirms the matching order exactly once. |
| REL-03 | Simulate an interrupted response after the order update commits but before Stripe receives acknowledgement. Redeliver the event. | Payment stays confirmed. Stock, receipts, notifications and fulfilment are applied at most once per intended action. |
| REL-04 | Restart the backend while a checkout is pending. Reload the original tab and retry with the same basket. | Saved identifiers allow the same eligible checkout to resume. The restart alone does not change the order or payment state. |
| REL-05 | Simulate email-provider downtime during confirmation, then recover delivery. | A paid order remains paid. Only outstanding messages are retried. Each recipient receives one intended message. |
| REL-06 | Restore a test backup into a separate empty database. Compare the restored orders, stock, invoices and event records with the recorded backup baseline. Reconcile later test payments. | Records match the baseline, later payments can be reconciled and no real messages or charges occur. Record elapsed recovery time and the data gap against any agreed recovery objectives. |

### Accessibility

Use [WCAG 2.2](https://www.w3.org/TR/WCAG22/) as the reference for these focused checks. Record the browser and assistive technology used. These checks alone do not establish full conformance.

| ID | Action | Expected result |
| --- | --- | --- |
| ACC-01 | Complete selection, quantity changes, checkout, cancellation and retry using only the keyboard. | All actions are reachable in logical order. Focus is visible, never trapped and unobscured by the sticky cart bar. |
| ACC-02 | Use a screen reader to review product selections, quantity controls, discounts, delivery charges and total. | Controls expose their purpose, product, value and state. The announced payable amount matches the visible amount. |
| ACC-03 | Trigger validation errors for a missing delivery field and invalid code, then correct them. | Each error identifies the field and explains how to fix it. Errors are announced, keyboard focus can reach them and valid entries are preserved. |
| ACC-04 | Change payment state from pending to paid and from pending to failed during status polling. | Each meaningful change is announced once without moving focus unexpectedly. Repeated polls do not repeat unchanged messages. |
| ACC-05 | Review the storefront at 200% text zoom and at 320 CSS pixels wide. Open the summary and retry controls. | Text remains readable, totals and actions remain available, and checkout requires no horizontal scrolling. |
| ACC-06 | Check text contrast and review paid, pending, failed and overdue labels without colour. | Normal text reaches 4.5 to 1 contrast and large text reaches 3 to 1. Status is communicated with text or another accessible cue. |

### Browser compatibility

| ID | Action | Expected result |
| --- | --- | --- |
| COMP-01 | Repeat card success, FPX return, decline and retry in desktop Chrome, Firefox and Safari, iOS Safari and Android Chrome. Record actual versions. | The correct order and payment state appear on return. The same eligible checkout resumes in the original tab. Record each browser and payment method separately. |
| COMP-02 | Inspect the rendered cart layout to identify the actual mobile-to-desktop breakpoint. Test one CSS pixel below, at and above it, then rotate a mobile device. | The intended layout activates at the observed width. No hidden total, overlapping action or duplicate submission. Item selection survives resize. |
| COMP-03 | Simulate unavailable or cleared tab storage during the return flow. Reload and attempt recovery. | The page stays usable. Missing storage cannot imply payment success or automatically launch a replacement payment. The buyer gets a clear route to check status. |

### Monitoring and audit

| ID | Action | Expected result |
| --- | --- | --- |
| OPS-01 | Trace one successful payment, one rejected webhook and one database failure through the application logs. | Support can distinguish acknowledged, ignored, rejected and applied events using safe request or event references. No sensitive payload is needed. |
| OPS-02 | Simulate repeated webhook processing failures and an order pending beyond a configured alert threshold. Restore processing. | A test alert reaches the designated test destination, identifies the affected operation and clears after recovery. Record time to detection and recovery. |
| OPS-03 | As authorised staff, adjust stock and change fulfilment status. Repeat a denied update as a buyer. | An audit record identifies the actor, time, action, outcome and relevant changes. Denied updates leave business records unchanged. Ordinary buyers cannot edit audit history. |

## Automated checks and evidence

Run these from the repository root. The database command targets the local Supabase stack by default in the installed CLI. The SQL files use temporary test data inside transactions that roll back.

```sh
npm run test:run -- src/lib/checkout-retry.test.ts
npm --prefix be run test:run -- tests/checkout.test.ts tests/stripeWebhook.test.ts
supabase test db supabase/tests/database
```

| Suite | Scope of the existing assertions | Local result on 19 December 2026 |
| --- | --- | --- |
| [Frontend retry](../src/lib/checkout-retry.test.ts) | Saved selection, key reuse, key changes and account separation | 2 passed |
| [Checkout service](../be/tests/checkout.test.ts) and [webhook route](../be/tests/stripeWebhook.test.ts) | Mocked service calls, session reuse, failure handling, signed event routing and RPC errors | 17 passed |
| [Database success](../supabase/tests/database/checkout_payment_success.test.sql), [retry](../supabase/tests/database/checkout_payment_retry.test.sql), [failure](../supabase/tests/database/checkout_payment_failure.test.sql) and [validation](../supabase/tests/database/checkout_payment_validation.test.sql) | State transitions, replay, late events, refunds, expiry, identifier and total checks, and role permissions | 21 assertions passed |

These 40 automated checks do not establish that the complete browser, Stripe, inventory, email or admin workflows passed. No manual case was marked passed from a unit test. The explicit test fixtures in the SQL files are independent of the order numbers used in the manual run.

### Read-only order comparison

Replace the example order number below with the local test order number. Run the first query before decline, after decline and after successful retry. Compare IDs locally and redact them in shared evidence. The second query counts the rows for that checkout key and totals its line items. Use a checkout created with a non-null key.

```sql
select order_number, id, checkout_key, stripe_checkout_session_id,
       stripe_payment_intent_id, status, payment_status, cancellation_reason,
       currency, subtotal, discount_total, shipping_total, grand_total
from public.orders
where order_number = 101;

select count(distinct o.id) as orders_for_key,
       count(oi.order_id) as item_rows,
       sum(oi.quantity) as units,
       sum(oi.line_total) as merchandise_subtotal
from public.orders o
left join public.order_items oi on oi.order_id = o.id
where o.checkout_key = (
  select checkout_key from public.orders where order_number = 101
);
```

For the example basket expect one order, one item row, two units and RM300 merchandise subtotal throughout. Also compare the overall order count in the isolated run. A duplicate created with a different key would not appear in the second query.

### Run log

Copy one row per case and variant. Keep a separate row when rerunning a failed case. Include only redacted evidence and test data.

| Case and variant | Date and tester | Build and viewport | Test order | Actual result | Status | Evidence or blocker |
| --- | --- | --- | --- | --- | --- | --- |
| PAY-03, first decline | — | — | — | — | Not run | — |
| PAY-05, resume from cart | — | — | — | — | Not run | — |
| PAY-06, successful retry | — | — | — | — | Not run | — |
| SEC-04, cross-account retry | — | — | — | — | Not run | — |
| PRIV-01, query string redaction | — | — | — | — | Not run | — |
| PERF-01, checkout creation | — | — | — | — | Not run | — |
| REL-03, lost acknowledgement | — | — | — | — | Not run | — |
| ACC-04, payment announcement | — | — | — | — | Not run | — |
| COMP-01, FPX return on iOS Safari | — | — | — | — | Not run | — |
| OPS-02, repeated webhook failures | — | — | — | — | Not run | — |

Before signing off a milestone, check the cases listed in the coverage table, link the run evidence and record any unresolved failures or blocked features.
