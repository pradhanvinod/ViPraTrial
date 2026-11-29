export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
        Legal &amp; Store Policies
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-brand-espresso">
        Privacy, Terms &amp; Refund Policy
      </h1>
      <p className="mt-3 rounded-xl border border-brand-brass/60 bg-brand-stone/60 p-4 text-xs text-brand-umber">
        Placeholder policy summary — confirm exact legal jurisdiction, GST/tax wording, and refund
        timelines with the café owner before public launch.
      </p>

      <div className="mt-8 space-y-8 text-sm leading-relaxed text-brand-umber">
        <section>
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            1. Order Acceptance &amp; Cancellation
          </h2>
          <p className="mt-2">
            Orders enter preparation once payment is verified via our payment gateway. Cancellations
            requested before barista acceptance are eligible for full refund; orders already in
            preparation may only be refunded for quality or fulfilment errors.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            2. Payment Security &amp; Data Privacy
          </h2>
          <p className="mt-2">
            We do not store raw card numbers or CVV credentials. All online payments are processed
            through our payment provider&apos;s encrypted checkout and verified server-side via signed
            webhooks. Contact details are collected solely for order fulfilment and reservation
            confirmations.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-semibold text-brand-espresso">
            3. Table Reservations
          </h2>
          <p className="mt-2">
            Tables are held for 15 minutes past the reserved slot time. Please notify the café if
            your party size changes or if you need to reschedule.
          </p>
        </section>
      </div>
    </div>
  );
}
