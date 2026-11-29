'use client';

import React, { useEffect, useState } from 'react';
import { PublicSettingsDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CartDrawer } from '@/modules/cart/CartDrawer';

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<PublicSettingsDto | null>(null);

  useEffect(() => {
    apiFetch<PublicSettingsDto>('/settings/public')
      .then(setSettings)
      .catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar cafeName={settings?.cafeName} />
      <main className="flex-1">{children}</main>
      <Footer
        cafeName={settings?.cafeName}
        address={settings?.address}
        phone={settings?.phone}
        email={settings?.email}
        isPlaceholderBranding={settings?.isPlaceholderBranding ?? true}
      />
      <CartDrawer />
    </div>
  );
}
