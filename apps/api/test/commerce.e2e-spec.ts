import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import { createHmac } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { OrderStatus } from '@prisma/client';

describe('Pradhans Cafe Commerce & Security API (Integration)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  let adminCookies: string[] = [];
  let staffCookies: string[] = [];
  let customerCookies: string[] = [];

  let availableProductId = '';
  let unavailableProductId = '';
  let largeOptionId = '';
  let oatMilkOptionId = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    prisma = app.get(PrismaService);

    // Log in seeded users
    const adminLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin@pradhanscafe.local', password: 'AdminPassword123!' })
      .expect(200);
    adminCookies = adminLogin.headers['set-cookie'] as unknown as string[];

    const staffLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'staff@pradhanscafe.local', password: 'StaffPassword123!' })
      .expect(200);
    staffCookies = staffLogin.headers['set-cookie'] as unknown as string[];

    const custLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'customer@pradhanscafe.local', password: 'CustomerPassword123!' })
      .expect(200);
    customerCookies = custLogin.headers['set-cookie'] as unknown as string[];
  });

  afterAll(async () => {
    await app.close();
  });

  it('Scenario 1: Health endpoints and public menu browsing work', async () => {
    await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    await request(app.getHttpServer()).get('/api/v1/health/db').expect(200);

    const menuRes = await request(app.getHttpServer()).get('/api/v1/menu').expect(200);
    expect(Array.isArray(menuRes.body.categories)).toBe(true);
    expect(menuRes.body.products.length).toBeGreaterThanOrEqual(5);

    const flatWhite = menuRes.body.products.find(
      (p: { slug: string }) => p.slug === 'signature-velvet-flat-white',
    );
    const tart = menuRes.body.products.find(
      (p: { slug: string }) => p.slug === 'dark-chocolate-tart',
    );
    expect(flatWhite).toBeDefined();
    expect(tart).toBeDefined();
    expect(tart.isAvailable).toBe(false);

    availableProductId = flatWhite.id;
    unavailableProductId = tart.id;

    const sizeGroup = flatWhite.modifierGroups.find((g: { name: string }) => g.name === 'Cup Size');
    const milkGroup = flatWhite.modifierGroups.find(
      (g: { name: string }) => g.name === 'Milk Choice',
    );
    largeOptionId = sizeGroup.options.find((o: { name: string }) => o.name.includes('Large')).id;
    oatMilkOptionId = milkGroup.options.find((o: { name: string }) => o.name.includes('Oat')).id;
  });

  it('Scenario 2: Customer cannot order unavailable products', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/orders/quote')
      .send({
        items: [{ productId: unavailableProductId, quantity: 1, modifierOptionIds: [] }],
        fulfilmentType: 'PICKUP',
      })
      .expect(400);
  });

  it('Scenario 3 & 5: Product customization and server quote totals are calculated authoritatively', async () => {
    // Base 24000 + Large 5000 + Oat 6000 = 35000 per unit * 2 = 70000 subtotal
    // WELCOME15 -> 15% of 70000 = 10500 discount -> taxable = 59500
    // Tax 5% (500 bps) = 2975; Pickup packaging fee = 1500; Total = 63975
    const quoteRes = await request(app.getHttpServer())
      .post('/api/v1/orders/quote')
      .send({
        items: [
          {
            productId: availableProductId,
            quantity: 2,
            modifierOptionIds: [largeOptionId, oatMilkOptionId],
          },
        ],
        couponCode: 'WELCOME15',
        fulfilmentType: 'PICKUP',
      })
      .expect(201);

    expect(quoteRes.body.subtotalMinor).toBe(70000);
    expect(quoteRes.body.discountMinor).toBe(10500);
    expect(quoteRes.body.taxMinor).toBe(2975);
    expect(quoteRes.body.feeMinor).toBe(1500);
    expect(quoteRes.body.totalMinor).toBe(63975);
  });

  it('Scenario 4: Invalid coupon codes are rejected', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/orders/quote')
      .send({
        items: [
          {
            productId: availableProductId,
            quantity: 1,
            modifierOptionIds: [largeOptionId, oatMilkOptionId],
          },
        ],
        couponCode: 'FAKE999',
        fulfilmentType: 'PICKUP',
      })
      .expect(400);
  });

  it('Scenario 6 & 7: Invalid webhook signatures rejected; duplicate valid webhook deduplicated', async () => {
    const idemp = `test-order-${Date.now()}`;
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .send({
        items: [
          {
            productId: availableProductId,
            quantity: 1,
            modifierOptionIds: [largeOptionId, oatMilkOptionId],
          },
        ],
        fulfilmentType: 'PICKUP',
        customerName: 'Test Buyer',
        customerPhone: '9876543210',
        customerEmail: 'buyer@example.com',
        idempotencyKey: idemp,
      })
      .expect(201);

    const { order, paymentSession } = createRes.body;
    expect(order.status).toBe(OrderStatus.PENDING_PAYMENT);
    expect(order.totalMinor).toBe(38250); // 35000 + 1750 tax + 1500 fee

    // Re-submitting same idempotencyKey returns deduplicated order
    const dupOrderRes = await request(app.getHttpServer())
      .post('/api/v1/orders')
      .send({
        items: [
          {
            productId: availableProductId,
            quantity: 1,
            modifierOptionIds: [largeOptionId, oatMilkOptionId],
          },
        ],
        fulfilmentType: 'PICKUP',
        customerName: 'Test Buyer',
        customerPhone: '9876543210',
        customerEmail: 'buyer@example.com',
        idempotencyKey: idemp,
      })
      .expect(201);
    expect(dupOrderRes.body.deduplicated).toBe(true);
    expect(dupOrderRes.body.order.id).toBe(order.id);

    const webhookPayload = JSON.stringify({
      id: `evt_${Date.now()}`,
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: `pay_test_${Date.now()}`,
            order_id: paymentSession.providerOrderId,
            amount: paymentSession.amountMinor,
          },
        },
      },
    });

    // Scenario 7: Invalid signature rejected
    await request(app.getHttpServer())
      .post('/api/v1/payments/webhook/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', 'bad_forged_signature')
      .send(webhookPayload)
      .expect(401);

    const webhookSecret =
      process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_test_placeholder_webhook_secret';
    const validSig = createHmac('sha256', webhookSecret).update(webhookPayload).digest('hex');

    // First valid webhook moves order to PLACED
    const wh1 = await request(app.getHttpServer())
      .post('/api/v1/payments/webhook/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .send(webhookPayload)
      .expect(200);
    expect(wh1.body.deduplicated).toBe(false);

    // Scenario 6: Second identical webhook is idempotently deduplicated
    const wh2 = await request(app.getHttpServer())
      .post('/api/v1/payments/webhook/razorpay')
      .set('Content-Type', 'application/json')
      .set('x-razorpay-signature', validSig)
      .send(webhookPayload)
      .expect(200);
    expect(wh2.body.deduplicated).toBe(true);

    const tracked = await request(app.getHttpServer())
      .get(`/api/v1/orders/${order.orderNumber}?token=${order.trackingToken}`)
      .expect(200);
    expect(tracked.body.status).toBe(OrderStatus.PLACED);

    // Order tracking without token or auth is forbidden
    await request(app.getHttpServer()).get(`/api/v1/orders/${order.orderNumber}`).expect(403);
  });

  it('Scenario 8 & 9: Admin permissions and staff role boundaries are enforced', async () => {
    // Unauthenticated rejected
    await request(app.getHttpServer()).get('/api/v1/admin/orders').expect(401);

    // Customer rejected from admin endpoints
    await request(app.getHttpServer())
      .get('/api/v1/admin/orders')
      .set('Cookie', customerCookies)
      .expect(403);

    // Staff cannot update business settings or staff permissions or product price
    await request(app.getHttpServer())
      .patch('/api/v1/admin/settings')
      .set('Cookie', staffCookies)
      .send({ cafeName: 'Hacked Cafe' })
      .expect(403);

    await request(app.getHttpServer())
      .get('/api/v1/admin/users')
      .set('Cookie', staffCookies)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/products/${availableProductId}`)
      .set('Cookie', staffCookies)
      .send({ basePriceMinor: 100 })
      .expect(400);

    // Admin can read analytics and users
    await request(app.getHttpServer())
      .get('/api/v1/admin/analytics')
      .set('Cookie', adminCookies)
      .expect(200);
  });

  it('Scenario 10: Reservation capacity cannot be exceeded under concurrent requests', async () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const avail = await request(app.getHttpServer())
      .get(`/api/v1/reservations/availability?date=${futureDate}&partySize=8`)
      .expect(200);

    const slot = avail.body.slots.find((s: { available: boolean }) => s.available);
    expect(slot).toBeDefined();

    // Default capacity = 24; 4 concurrent requests of 8 seats (32 total) -> at most 3 can succeed!
    const results = await Promise.all(
      [1, 2, 3, 4].map((idx) =>
        request(app.getHttpServer())
          .post('/api/v1/reservations')
          .send({
            customerName: `Guest ${idx}`,
            customerEmail: `guest${idx}@example.com`,
            customerPhone: `980000001${idx}`,
            partySize: 8,
            slotStartUtc: slot.slotStartUtc,
          }),
      ),
    );

    const successes = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);
    expect(successes.length).toBe(3);
    expect(conflicts.length).toBe(1);

    // Cleanup created test reservations
    await prisma.reservation.deleteMany({
      where: { slotStartUtc: new Date(slot.slotStartUtc) },
    });
  });

  it('Scenario 11: Product updates via admin appear immediately on public menu', async () => {
    const prod = await prisma.product.findUnique({ where: { id: availableProductId } });
    const origPrice = prod!.basePriceMinor;

    await request(app.getHttpServer())
      .patch(`/api/v1/admin/products/${availableProductId}`)
      .set('Cookie', adminCookies)
      .send({ basePriceMinor: 26500 })
      .expect(200);

    const publicRes = await request(app.getHttpServer())
      .get('/api/v1/products/signature-velvet-flat-white')
      .expect(200);
    expect(publicRes.body.basePriceMinor).toBe(26500);

    // Restore original price
    await request(app.getHttpServer())
      .patch(`/api/v1/admin/products/${availableProductId}`)
      .set('Cookie', adminCookies)
      .send({ basePriceMinor: origPrice })
      .expect(200);
  });
});
