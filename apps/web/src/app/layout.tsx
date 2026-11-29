import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/modules/authentication/AuthContext';
import { CartProvider } from '@/modules/cart/CartContext';
import { StorefrontShell } from '@/modules/layout/StorefrontShell';

export const metadata: Metadata = {
  title: "[PLACEHOLDER: Pradhan's Cafe] — Artisanal Coffee & Commerce",
  description:
    'Immersive 3D cafe storefront with online ordering, table reservations, and real-time order tracking.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-brand-cream font-sans text-brand-espresso antialiased">
        <AuthProvider>
          <CartProvider>
            <StorefrontShell>{children}</StorefrontShell>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
