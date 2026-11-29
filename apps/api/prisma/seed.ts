import { PrismaClient, UserRole, CouponType, FulfilmentType } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function main() {
  console.log('Seeding Pradhan\'s Cafe baseline data (placeholder business data)...');

  // 1. Business Settings (clearly marked placeholder branding until owner confirms)
  await prisma.businessSettings.upsert({
    where: { id: 'default' },
    update: {
      address:
        '[PLACEHOLDER: Vivence Tranquil Gardens, Pattanagere, Rajarajeshwari Nagar, Bengaluru 560098]',
    },
    create: {
      id: 'default',
      cafeName: "[PLACEHOLDER: Pradhan's Cafe]",
      tagline: '[PLACEHOLDER: Small-Batch Roastery & Espresso Bar]',
      isPlaceholderBranding: true,
      address: '[PLACEHOLDER: Vivence Tranquil Gardens, Pattanagere, Rajarajeshwari Nagar, Bengaluru 560098]',
      phone: '[PLACEHOLDER: +91 98000 00000]',
      email: 'hello@pradhanscafe.invalid',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      taxRateBps: 500, // 5% GST
      packagingFeeMinor: 1500, // Rs 15.00
      deliveryFeeMinor: 4000, // Rs 40.00
      minDeliveryOrderMinor: 25000, // Rs 250.00
      supportedFulfilments: [FulfilmentType.PICKUP, FulfilmentType.DINE_IN, FulfilmentType.DELIVERY],
      openingHoursJson: {
        monday: { open: '08:00', close: '22:00' },
        tuesday: { open: '08:00', close: '22:00' },
        wednesday: { open: '08:00', close: '22:00' },
        thursday: { open: '08:00', close: '22:00' },
        friday: { open: '08:00', close: '23:00' },
        saturday: { open: '08:00', close: '23:00' },
        sunday: { open: '08:30', close: '22:00' },
      },
      heroHeadline: '[PLACEHOLDER: Architectural Warmth Meets Single-Origin Craft]',
      heroSubheadline:
        '[PLACEHOLDER: Replace with your verified cafe atmosphere, roasting philosophy, and physical interior photography.]',
      storySummary:
        '[PLACEHOLDER: Founded around warm timber, natural daylight, and precision espresso extraction. Update this story in Admin > Settings without touching code.]',
      reservationSlotMinutes: 90,
      reservationMaxCapacity: 24,
      reservationMaxPartySize: 8,
      reservationAutoConfirm: false,
    },
  });

  // 2. Demo Users (development/staging only — replace before production)
  const users = [
    {
      name: 'Cafe Owner (Admin)',
      email: 'admin@pradhanscafe.local',
      phone: '+919800000001',
      role: UserRole.ADMIN,
      password: 'AdminPassword123!',
    },
    {
      name: 'Floor Manager',
      email: 'manager@pradhanscafe.local',
      phone: '+919800000002',
      role: UserRole.MANAGER,
      password: 'ManagerPassword123!',
    },
    {
      name: 'Head Barista (Staff)',
      email: 'staff@pradhanscafe.local',
      phone: '+919800000003',
      role: UserRole.STAFF,
      password: 'StaffPassword123!',
    },
    {
      name: 'Sample Customer',
      email: 'customer@pradhanscafe.local',
      phone: '+919800000004',
      role: UserRole.CUSTOMER,
      password: 'CustomerPassword123!',
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, role: u.role },
      create: {
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        passwordHash: hashPassword(u.password),
      },
    });
  }

  // 3. Categories
  const categoriesData = [
    {
      name: 'Espresso & Milk',
      slug: 'espresso-milk',
      description: 'Precision double-ristretto espresso and velvety steamed milk.',
      sortOrder: 1,
    },
    {
      name: 'Pour-Over & Filter',
      slug: 'pour-over-filter',
      description: 'Single-origin hand-poured brews highlighting terroir and clarity.',
      sortOrder: 2,
    },
    {
      name: 'Cold Brew & Signatures',
      slug: 'cold-brew-signatures',
      description: '18-hour cold extractions and seasonal house creations.',
      sortOrder: 3,
    },
    {
      name: 'Artisan Bakery',
      slug: 'artisan-bakery',
      description: 'Laminated viennoiserie and small-batch morning bakes.',
      sortOrder: 4,
    },
  ];

  const categoryMap: Record<string, string> = {};
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, sortOrder: cat.sortOrder },
      create: cat,
    });
    categoryMap[cat.slug] = record.id;
  }

  // 4. Placeholder Products + Modifier Groups (with verified clean images from public/images/)
  const productsData = [
    {
      slug: 'signature-velvet-flat-white',
      categoryId: categoryMap['espresso-milk'],
      name: '[Sample] House Velvet Flat White',
      description:
        'Double ristretto of washed Chikmagalur Arabica folded into micro-textured milk.',
      basePriceMinor: 24000,
      imageUrl: '/images/espresso-extraction.jpg',
      posterUrl: '/images/espresso-extraction.jpg',
      dietaryTags: ['Vegetarian', 'Single Origin'],
      isAvailable: true,
      isFeatured: true,
      addCoffeeModifiers: true,
    },
    {
      slug: 'artisan-cappuccino',
      categoryId: categoryMap['espresso-milk'],
      name: '[Sample] Classic Cortado & Cappuccino',
      description: 'Balanced espresso with thick glossy foam and bittersweet cocoa finish.',
      basePriceMinor: 22000,
      imageUrl: '/images/coffee-steaming-cup.jpg',
      posterUrl: '/images/coffee-steaming-cup.jpg',
      dietaryTags: ['Vegetarian'],
      isAvailable: true,
      isFeatured: true,
      addCoffeeModifiers: true,
    },
    {
      slug: 'manual-v60-pour-over',
      categoryId: categoryMap['pour-over-filter'],
      name: '[Sample] Single-Estate V60 Pour-Over',
      description: 'Clean, aromatic manual pour brewed to order with jasmine and stone-fruit notes.',
      basePriceMinor: 28000,
      imageUrl: '/images/coffee-pourover.jpg',
      posterUrl: '/images/coffee-pourover.jpg',
      dietaryTags: ['Vegan', 'Dairy-Free', 'Organic'],
      isAvailable: true,
      isFeatured: true,
      addCoffeeModifiers: false,
    },
    {
      slug: 'kyoto-slow-cold-brew',
      categoryId: categoryMap['cold-brew-signatures'],
      name: '[Sample] 18-Hour Slow Cold Brew',
      description: 'Steeped cold overnight for dark chocolate sweetness and zero bitterness.',
      basePriceMinor: 25000,
      imageUrl: '/images/cold-brew-glass.jpg',
      posterUrl: '/images/cold-brew-glass.jpg',
      dietaryTags: ['Vegan', 'Sugar-Free'],
      isAvailable: true,
      isFeatured: true,
      addCoffeeModifiers: true,
    },
    {
      slug: 'french-butter-croissant',
      categoryId: categoryMap['artisan-bakery'],
      name: '[Sample] Cultured Butter Croissant',
      description: '27-layer laminated pastry baked crisp and golden every morning.',
      basePriceMinor: 19000,
      imageUrl: '/images/artisan-bakery-slate.jpg',
      posterUrl: '/images/artisan-bakery-slate.jpg',
      dietaryTags: ['Vegetarian', 'Freshly Baked'],
      isAvailable: true,
      isFeatured: true,
      addCoffeeModifiers: false,
    },
    {
      slug: 'dark-chocolate-tart',
      categoryId: categoryMap['artisan-bakery'],
      name: '[Sample] 70% Single-Origin Chocolate Tart',
      description: 'Silky ganache in a toasted hazelnut shortcrust shell (seasonal availability).',
      basePriceMinor: 31000,
      imageUrl: '/images/artisan-bread-board.jpg',
      posterUrl: '/images/artisan-bread-board.jpg',
      dietaryTags: ['Vegetarian'],
      isAvailable: false, // Intentionally unavailable to verify out-of-stock enforcement
      isFeatured: false,
      addCoffeeModifiers: false,
    },
  ];

  for (const prod of productsData) {
    const existing = await prisma.product.findUnique({ where: { slug: prod.slug } });
    if (existing) {
      await prisma.product.update({
        where: { id: existing.id },
        data: { imageUrl: prod.imageUrl, posterUrl: prod.posterUrl },
      });
    } else {
      const created = await prisma.product.create({
        data: {
          categoryId: prod.categoryId,
          name: prod.name,
          slug: prod.slug,
          description: prod.description,
          basePriceMinor: prod.basePriceMinor,
          imageUrl: prod.imageUrl,
          posterUrl: prod.posterUrl,
          dietaryTags: prod.dietaryTags,
          isAvailable: prod.isAvailable,
          isFeatured: prod.isFeatured,
        },
      });

      if (prod.addCoffeeModifiers) {
        await prisma.modifierGroup.create({
          data: {
            productId: created.id,
            name: 'Cup Size',
            required: true,
            minSelect: 1,
            maxSelect: 1,
            sortOrder: 1,
            options: {
              create: [
                { name: 'Regular (240ml)', priceDeltaMinor: 0, sortOrder: 1 },
                { name: 'Large (340ml)', priceDeltaMinor: 5000, sortOrder: 2 },
              ],
            },
          },
        });

        await prisma.modifierGroup.create({
          data: {
            productId: created.id,
            name: 'Milk Choice',
            required: true,
            minSelect: 1,
            maxSelect: 1,
            sortOrder: 2,
            options: {
              create: [
                { name: 'Full Cream Dairy', priceDeltaMinor: 0, sortOrder: 1 },
                { name: 'Barista Oat Milk', priceDeltaMinor: 6000, sortOrder: 2 },
                { name: 'Roasted Almond Milk', priceDeltaMinor: 6000, sortOrder: 3 },
              ],
            },
          },
        });

        await prisma.modifierGroup.create({
          data: {
            productId: created.id,
            name: 'Extra Shots & Syrups',
            required: false,
            minSelect: 0,
            maxSelect: 2,
            sortOrder: 3,
            options: {
              create: [
                { name: 'Extra Espresso Shot', priceDeltaMinor: 5500, sortOrder: 1 },
                { name: 'House Vanilla Bean Syrup', priceDeltaMinor: 3500, sortOrder: 2 },
                { name: 'Organic Jaggery Caramel', priceDeltaMinor: 3500, sortOrder: 3 },
              ],
            },
          },
        });
      }
    }
  }

  // 5. Coupons
  await prisma.coupon.upsert({
    where: { code: 'WELCOME15' },
    update: {},
    create: {
      code: 'WELCOME15',
      description: '15% off orders above Rs 300 (up to Rs 150)',
      type: CouponType.PERCENT,
      value: 15,
      minOrderMinor: 30000,
      maxDiscountMinor: 15000,
      usageLimit: 500,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'FLAT50' },
    update: {},
    create: {
      code: 'FLAT50',
      description: 'Flat Rs 50 off orders above Rs 250',
      type: CouponType.FIXED,
      value: 5000,
      minOrderMinor: 25000,
      usageLimit: 500,
      isActive: true,
    },
  });

  console.log('Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
