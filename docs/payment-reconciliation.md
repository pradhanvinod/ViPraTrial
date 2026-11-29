# Payment Reconciliation & Webhook Guide

## 1. Authoritative Payment Lifecycle
1. Customer submits checkout -> Backend `POST /api/v1/orders` recalculates line items, modifiers, coupon discount, tax, and fees from PostgreSQL, creates `Order (PENDING_PAYMENT)` + `Payment (PENDING)` + Razorpay order (`providerOrderId`).
2. Customer completes payment in Razorpay checkout.
3. **Verification:** Payment is confirmed **only** via:
   - `POST /api/v1/payments/webhook/razorpay` (verifies `x-razorpay-signature` via HMAC-SHA256 against raw request body using `RAZORPAY_WEBHOOK_SECRET`), OR
   - `POST /api/v1/payments/razorpay/verify` (verifies `razorpay_order_id|razorpay_payment_id` HMAC-SHA256 against `RAZORPAY_KEY_SECRET`).
4. Duplicate webhook deliveries are safely ignored via the unique `PaymentWebhookEvent.providerEventId` constraint.

## 2. Daily Reconciliation Steps
1. Export settled payments from the Razorpay Dashboard for the target date.
2. Compare `providerOrderId` / `providerPaymentId` and `amountMinor` (paise) against `Payment` rows where `status = 'CAPTURED'`.
3. Investigate any order stuck in `PENDING_PAYMENT` or `PAYMENT_FAILED` where Razorpay shows `captured` — trigger webhook redelivery from Razorpay Dashboard rather than manually editing database status.
4. Check `AuditLog` (`action = 'PAYMENT_CAPTURED'` or `'PAYMENT_FAILED'`) for traceability.
