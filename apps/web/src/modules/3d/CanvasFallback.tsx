'use client';

import Image from 'next/image';

interface CanvasFallbackProps {
  title: string;
  subtitle?: string;
  posterUrl?: string | null;
  compact?: boolean;
}

export function CanvasFallback({
  title,
  subtitle = 'Interactive 3D view paused or unavailable on this device. Full menu and ordering remain active.',
  posterUrl,
  compact = false,
}: CanvasFallbackProps) {
  return (
    <div
      className={`relative flex w-full flex-col justify-end overflow-hidden rounded-2xl border border-brand-line bg-brand-stone/60 ${
        compact ? 'min-h-[260px] p-6' : 'min-h-[380px] p-8 lg:min-h-[460px]'
      }`}
      role={posterUrl ? undefined : 'img'}
      aria-label={posterUrl ? undefined : title}
    >
      {posterUrl ? (
        <>
          <Image
            src={posterUrl}
            alt={title}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 50vw"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-brand-espresso/85 via-brand-espresso/30 to-transparent"
          />
          <div className="relative z-10 max-w-md text-left">
            <p className="font-display text-2xl font-semibold text-white">{title}</p>
            <p className="mt-1 text-xs leading-relaxed text-brand-cream/90">{subtitle}</p>
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center text-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            className="mb-4 h-36 w-36 text-brand-roast/80"
            fill="none"
          >
            <ellipse cx="120" cy="182" rx="68" ry="14" stroke="currentColor" strokeWidth="2.5" />
            <path
              d="M72 98 C72 152, 86 174, 120 174 C154 174, 168 152, 168 98 Z"
              fill="#FFFFFF"
              stroke="currentColor"
              strokeWidth="2.5"
            />
            <ellipse
              cx="120"
              cy="98"
              rx="48"
              ry="12"
              fill="#4A2E1B"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path
              d="M168 112 C188 112, 192 142, 165 148"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <path
              d="M104 72 C98 58, 110 48, 104 34 M124 68 C118 54, 130 44, 124 30 M142 74 C136 60, 148 50, 142 36"
              stroke="#C59B6D"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          <div className="relative z-10 max-w-sm">
            <p className="font-display text-xl font-semibold text-brand-espresso">{title}</p>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-umber">{subtitle}</p>
          </div>
        </div>
      )}
    </div>
  );
}
