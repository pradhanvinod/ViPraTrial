import Link from 'next/link';

export function Footer({
  cafeName = "[PLACEHOLDER: Pradhan's Cafe]",
  address = '[PLACEHOLDER: Address to be confirmed by owner]',
  phone = '[PLACEHOLDER: +91 98000 00000]',
  email = 'hello@pradhanscafe.invalid',
  isPlaceholderBranding = true,
}: {
  cafeName?: string;
  address?: string;
  phone?: string;
  email?: string;
  isPlaceholderBranding?: boolean;
}) {
  return (
    <footer className="border-t border-brand-line bg-brand-espresso text-brand-cream">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <p className="font-display text-2xl font-semibold">
            {cafeName.replace('[PLACEHOLDER: ', '').replace(']', '')}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-brand-cream/75">
            Small-batch roastery, calibrated espresso bar, and warm architectural hospitality.
          </p>
          {isPlaceholderBranding && (
            <p className="mt-3 inline-block rounded border border-brand-brass/40 px-2.5 py-1 text-[11px] text-brand-brass">
              Placeholder brand profile — editable in Admin &gt; Settings
            </p>
          )}
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-brass">
            Explore
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-brand-cream/80">
            <li>
              <Link href="/menu" className="hover:text-white">
                Order Menu
              </Link>
            </li>
            <li>
              <Link href="/reservations" className="hover:text-white">
                Reserve a Table
              </Link>
            </li>
            <li>
              <Link href="/story" className="hover:text-white">
                Our Story &amp; Sourcing
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-white">
                Location &amp; Hours
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-brass">
            Customer Care
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-brand-cream/80">
            <li>
              <Link href="/checkout" className="hover:text-white">
                Checkout &amp; Bag
              </Link>
            </li>
            <li>
              <Link href="/account" className="hover:text-white">
                Account &amp; Orders
              </Link>
            </li>
            <li>
              <Link href="/policies" className="hover:text-white">
                Privacy, Terms &amp; Refunds
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-brass">
            Visit
          </h2>
          <p className="mt-4 text-sm text-brand-cream/80">{address}</p>
          <p className="mt-2 text-sm text-brand-cream/80">{phone}</p>
          <p className="mt-1 text-sm text-brand-cream/80">{email}</p>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center text-xs text-brand-cream/60">
        &copy; {new Date().getFullYear()} {cafeName.replace('[PLACEHOLDER: ', '').replace(']', '')}.
        All commercial operations powered by server-verified checkout.
      </div>
    </footer>
  );
}
