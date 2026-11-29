'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight, Calendar, Coffee, MapPin } from 'lucide-react';
import { CategoryDto, ProductDto, PublicSettingsDto } from '@pradhans-cafe/shared-types';
import { apiFetch } from '@/lib/api';
import { CanvasFallback } from '@/modules/3d/CanvasFallback';
import { CAFE_BAR_HOTSPOTS } from '@/modules/3d/CafeExperienceScene';
import { ProductCard } from '@/modules/menu/ProductCard';

const HeroCanvasLazy = dynamic(
  async () => {
    const [{ CafeCanvas }, { HeroCoffeeScene }] = await Promise.all([
      import('@/modules/3d/CafeCanvas'),
      import('@/modules/3d/HeroCoffeeScene'),
    ]);
    return function Hero3D() {
      return (
        <CafeCanvas
          fallbackTitle="[PLACEHOLDER: Signature Artisanal Espresso]"
          fallbackSubtitle="Interactive 3D cup experience. Full menu and ordering remain available."
          posterUrl="/images/coffee-steaming-cup.jpg"
          cameraPosition={[0, 1.35, 3.6]}
          fov={38}
          ariaLabel="Interactive 3D espresso cup and saucer"
        >
          <HeroCoffeeScene />
        </CafeCanvas>
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <CanvasFallback
        title="Preparing 3D Espresso Experience..."
        posterUrl="/images/coffee-steaming-cup.jpg"
      />
    ),
  },
);

const StoryBeanCanvasLazy = dynamic(
  async () => {
    const [{ CafeCanvas }, { CoffeeBeanField }] = await Promise.all([
      import('@/modules/3d/CafeCanvas'),
      import('@/modules/3d/CoffeeBeanField'),
    ]);
    return function Story3D({ progress }: { progress: number }) {
      return (
        <CafeCanvas
          fallbackTitle="Small-Batch Roasting & Pour-Over Craft"
          posterUrl="/images/coffee-pourover.jpg"
          compact
          className="h-[280px] w-full lg:h-[340px]"
          cameraPosition={[0, 0.4, 3.4]}
          fov={40}
          ariaLabel="Interactive 3D coffee beans and pour-over kettle"
        >
          <CoffeeBeanField scrollProgress={progress} />
        </CafeCanvas>
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <CanvasFallback
        title="Loading 3D craft vignette..."
        posterUrl="/images/coffee-pourover.jpg"
        compact
      />
    ),
  },
);

const BarExperienceCanvasLazy = dynamic(
  async () => {
    const [{ CafeCanvas }, { CafeExperienceScene }] = await Promise.all([
      import('@/modules/3d/CafeCanvas'),
      import('@/modules/3d/CafeExperienceScene'),
    ]);
    return function Experience3D({ hotspot }: { hotspot: string }) {
      return (
        <CafeCanvas
          fallbackTitle="Architectural Espresso Bar"
          fallbackSubtitle="Explore our espresso bar stations below or reserve a table in person."
          posterUrl="/images/cafe-espresso-bar.jpg"
          className="h-[340px] w-full lg:h-[420px]"
          cameraPosition={[0, 1.65, 4.2]}
          fov={40}
          ariaLabel="Interactive 3D cafe espresso bar counter"
        >
          <CafeExperienceScene activeHotspot={hotspot} />
        </CafeCanvas>
      );
    };
  },
  {
    ssr: false,
    loading: () => (
      <CanvasFallback
        title="Loading Espresso Bar 3D Scene..."
        posterUrl="/images/cafe-espresso-bar.jpg"
      />
    ),
  },
);

export function HomePageClient() {
  const [settings, setSettings] = useState<PublicSettingsDto | null>(null);
  const [featured, setFeatured] = useState<ProductDto[]>([]);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeHotspot, setActiveHotspot] = useState(CAFE_BAR_HOTSPOTS[2].id);

  const storySectionRef = useRef<HTMLElement>(null);
  const heroTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<PublicSettingsDto>('/settings/public'),
      apiFetch<{ categories: CategoryDto[]; products: ProductDto[] }>('/menu?featured=true'),
    ])
      .then(([s, menu]) => {
        setSettings(s);
        setFeatured(menu.products.slice(0, 6));
      })
      .catch((err) => {
        setMenuError(err instanceof Error ? err.message : 'Unable to load cafe catalog');
      })
      .finally(() => setLoadingMenu(false));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      if (heroTextRef.current) {
        gsap.from(heroTextRef.current.children, {
          y: 10,
          duration: 0.45,
          stagger: 0.06,
          ease: 'power2.out',
        });
      }

      if (storySectionRef.current) {
        ScrollTrigger.create({
          trigger: storySectionRef.current,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => setScrollProgress(self.progress),
        });
      }
    });

    return () => ctx.revert();
  }, []);

  const cafeTitle = (settings?.cafeName || "[PLACEHOLDER: Pradhan's Cafe]")
    .replace('[PLACEHOLDER: ', '')
    .replace(']', '');

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-20">
        <div ref={heroTextRef} className="lg:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-roast">
            {settings?.tagline || '[PLACEHOLDER: Small-Batch Roastery & Espresso Bar]'}
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-brand-espresso sm:text-5xl lg:text-6xl">
            {settings?.heroHeadline || '[PLACEHOLDER: Architectural Warmth Meets Single-Origin Craft]'}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-brand-umber">
            {settings?.heroSubheadline ||
              '[PLACEHOLDER: Replace with your verified cafe atmosphere, roasting philosophy, and physical interior references.]'}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-brand-espresso px-7 py-3.5 text-sm font-semibold text-brand-cream transition hover:bg-brand-roast focus:outline-none focus:ring-2 focus:ring-brand-roast focus:ring-offset-2"
            >
              Order from Menu
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/reservations"
              className="inline-flex items-center gap-2 rounded-full border border-brand-line bg-brand-ivory px-6 py-3.5 text-sm font-semibold text-brand-espresso transition hover:border-brand-roast"
            >
              <Calendar className="h-4 w-4 text-brand-roast" aria-hidden="true" />
              Book a Table
            </Link>
          </div>

          <p className="mt-6 text-xs text-brand-umber">
            3D scenes load progressively and never block browsing, ordering, or reservations.
          </p>
        </div>

        <div className="lg:col-span-6">
          <HeroCanvasLazy />
        </div>
      </section>

      {/* 2. Featured Menu Selection */}
      <section className="border-y border-brand-line bg-brand-ivory py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
                Signature Offerings
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-brand-espresso sm:text-4xl">
                Curated Daily Menu
              </h2>
            </div>
            <Link
              href="/menu"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-roast hover:text-brand-espresso"
            >
              View full menu
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {loadingMenu ? (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-brand-line bg-brand-stone/60"
                />
              ))}
            </div>
          ) : menuError ? (
            <div className="mt-8 rounded-2xl border border-brand-line bg-brand-cream p-6 text-sm text-brand-umber">
              {menuError}
            </div>
          ) : (
            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  currency={settings?.currency || 'INR'}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Brand Story + Scroll-Triggered 3D */}
      <section ref={storySectionRef} className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <StoryBeanCanvasLazy progress={scrollProgress} />
          </div>
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
              Our Craft &amp; Provenance
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-brand-espresso sm:text-4xl">
              From Roast Curve to Physical Space
            </h2>
            <p className="mt-4 text-base leading-relaxed text-brand-umber">
              {settings?.storySummary ||
                '[PLACEHOLDER: Replace with your verified cafe origin story, roasting approach, and physical interior details.]'}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-brand-line bg-brand-ivory p-4">
                <Coffee className="h-5 w-5 text-brand-roast" aria-hidden="true" />
                <h3 className="mt-2 font-display text-lg font-semibold">Single-Estate Lots</h3>
                <p className="mt-1 text-xs leading-relaxed text-brand-umber">
                  Dialed every morning for sweetness, balance, and clean tactile finish.
                </p>
              </div>
              <div className="rounded-xl border border-brand-line bg-brand-ivory p-4">
                <MapPin className="h-5 w-5 text-brand-roast" aria-hidden="true" />
                <h3 className="mt-2 font-display text-lg font-semibold">Grounded in Place</h3>
                <p className="mt-1 text-xs leading-relaxed text-brand-umber">
                  Warm wood, honed stone, and calm daylight hospitality in {cafeTitle}.
                </p>
              </div>
            </div>
            <Link
              href="/story"
              className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-brand-roast hover:text-brand-espresso"
            >
              Read our story
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Interactive 3D Cafe Bar Experience */}
      <section className="border-t border-brand-line bg-brand-stone/50 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
              Interactive Bar Vignette
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-brand-espresso sm:text-4xl">
              Inside the Espresso Bar
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-umber">
              Select a station below to smoothly move the camera across our brewing bar, or reserve
              your seat to experience it in person.
            </p>
          </div>

          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-8">
              <BarExperienceCanvasLazy hotspot={activeHotspot} />
            </div>
            <div className="space-y-3 lg:col-span-4">
              {CAFE_BAR_HOTSPOTS.map((spot) => {
                const active = activeHotspot === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => setActiveHotspot(spot.id)}
                    aria-pressed={active}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      active
                        ? 'border-brand-roast bg-brand-ivory shadow-sm'
                        : 'border-brand-line bg-brand-cream/70 hover:border-brand-brass'
                    }`}
                  >
                    <p className="font-display text-lg font-semibold text-brand-espresso">
                      {spot.label}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-brand-umber">{spot.detail}</p>
                  </button>
                );
              })}

              <Link
                href="/reservations"
                className="mt-4 block w-full rounded-full bg-brand-espresso py-3 text-center text-sm font-semibold text-brand-cream transition hover:bg-brand-roast"
              >
                Reserve a Table
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Physical Cafe Atmosphere Gallery */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-roast">
              Space &amp; Atmosphere
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-brand-espresso sm:text-4xl">
              Designed for Slow Mornings
            </h2>
          </div>
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-roast hover:text-brand-espresso"
          >
            Location &amp; hours
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { src: '/images/espresso-extraction.jpg', alt: 'Double espresso shot extraction at the bar' },
            { src: '/images/cold-brew-glass.jpg', alt: 'Chilled slow-steeped cold brew over ice and roasted beans' },
            { src: '/images/cafe-interior-modern.jpg', alt: 'Timber ceiling slats and olive lounge seating' },
            { src: '/images/artisan-bakery-slate.jpg', alt: 'Warm laminated loaves and morning bakes on slate' },
          ].map((photo) => (
            <div
              key={photo.src}
              className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-brand-line bg-brand-stone"
            >
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                className="object-cover transition duration-500 hover:scale-[1.03]"
                sizes="(max-width: 768px) 100vw, 25vw"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
