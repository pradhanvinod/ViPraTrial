'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { SceneErrorBoundary } from './SceneErrorBoundary';
import { CanvasFallback } from './CanvasFallback';

interface CafeCanvasProps {
  children: React.ReactNode;
  fallbackTitle: string;
  fallbackSubtitle?: string;
  posterUrl?: string | null;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  compact?: boolean;
  ariaLabel?: string;
}

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl')),
    );
  } catch {
    return false;
  }
}

export function CafeCanvas({
  children,
  fallbackTitle,
  fallbackSubtitle,
  posterUrl,
  className = 'h-[380px] w-full lg:h-[480px]',
  cameraPosition = [0, 1.35, 3.8],
  fov = 38,
  compact = false,
  ariaLabel,
}: CafeCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [isTabActive, setIsTabActive] = useState(true);
  const [manualStatic, setManualStatic] = useState(false);

  useEffect(() => {
    setWebglSupported(detectWebGLSupport());
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(media.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    media.addEventListener('change', onChange);

    const onVisibility = () => setIsTabActive(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      media.removeEventListener('change', onChange);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setIsVisible(entries[0].isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fallback = (
    <CanvasFallback
      title={fallbackTitle}
      subtitle={fallbackSubtitle}
      posterUrl={posterUrl}
      compact={compact}
    />
  );

  if (webglSupported === false || manualStatic) {
    return (
      <div ref={containerRef} className="relative">
        {fallback}
        {webglSupported && (
          <button
            type="button"
            onClick={() => setManualStatic(false)}
            className="mt-2 text-xs font-medium text-brand-roast underline underline-offset-4 hover:text-brand-espresso"
          >
            Enable interactive 3D view
          </button>
        )}
      </div>
    );
  }

  if (webglSupported === null) {
    return (
      <div ref={containerRef} className="relative">
        {fallback}
      </div>
    );
  }

  const shouldAnimate = isVisible && isTabActive && !reducedMotion;

  return (
    <div ref={containerRef} className="relative">
      <SceneErrorBoundary fallback={fallback}>
        <div
          className={`relative overflow-hidden rounded-2xl border border-brand-line bg-gradient-to-b from-brand-stone/70 to-brand-cream ${className}`}
          role="region"
          aria-label={ariaLabel || fallbackTitle}
        >
          <Suspense fallback={fallback}>
            <Canvas
              dpr={[1, 1.5]}
              frameloop={shouldAnimate ? 'always' : 'demand'}
              camera={{ position: cameraPosition, fov }}
              gl={{ antialias: true, powerPreference: 'high-performance', alpha: true }}
            >
              {children}
            </Canvas>
          </Suspense>

          <button
            type="button"
            onClick={() => setManualStatic(true)}
            className="absolute bottom-3 right-3 rounded-full border border-brand-line bg-brand-ivory/90 px-3 py-1 text-[11px] font-medium text-brand-umber transition hover:text-brand-espresso focus:outline-none focus:ring-2 focus:ring-brand-roast"
          >
            Static view
          </button>
        </div>
      </SceneErrorBoundary>
    </div>
  );
}
