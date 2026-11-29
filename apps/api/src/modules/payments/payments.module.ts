import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Headers,
  HttpCode,
  HttpStatus,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Post,
  RawBodyRequest,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Order, OrderStatus, Payment, PaymentStatus, Prisma } from '@prisma/client';
import { IsString } from 'class-validator';
import { Request } from 'express';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { verifyHmacSha256Hex } from '../../common/crypto.util';
import { AuditLogsService } from '../audit-logs/audit-logs.module';

class VerifyRazorpayPaymentDto {
  @IsString()
  orderNumber!: string;

  @IsString()
  trackingToken!: string;

  @IsString()
  razorpayOrderId!: string;

  @IsString()
  razorpayPaymentId!: string;

  @IsString()
  razorpaySignature!: string;
}

class RetryPaymentDto {
  @IsString()
  trackingToken!: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private getKeyId(): string {
    return process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder_key_id';
  }

  private getKeySecret(): string {
    return process.env.RAZORPAY_KEY_SECRET || 'rzp_test_placeholder_key_secret';
  }

  private getWebhookSecret(): string {
    return process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_test_placeholder_webhook_secret';
  }

  private isPlaceholderSandbox(): boolean {
    const key = this.getKeyId();
    return key.startsWith('rzp_test_placeholder') || process.env.NODE_ENV === 'test';
  }

  async createPaymentSessionForOrder(order: Order) {
    let providerOrderId = `order_sbx_${randomBytes(8).toString('hex')}`;

    if (!this.isPlaceholderSandbox()) {
      const auth = Buffer.from(`${this.getKeyId()}:${this.getKeySecret()}`).toString('base64');
      const res = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: order.totalMinor,
          currency: order.currency,
          receipt: order.orderNumber,
        }),
      });
      if (!res.ok) {
        throw new BadRequestException('Failed to create Razorpay payment session');
      }
      const data = (await res.json()) as { id: string };
      providerOrderId = data.id;
    }

    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        provider: 'RAZORPAY',
        providerOrderId,
        amountMinor: order.totalMinor,
        currency: order.currency,
        status: PaymentStatus.PENDING,
      },
    });

    return this.buildClientSessionPayload(order, payment);
  }

  buildClientSessionPayload(order: Order, payment: Payment) {
    return {
      provider: 'RAZORPAY',
      sandboxMode: this.isPlaceholderSandbox(),
      keyId: this.getKeyId(),
      providerOrderId: payment.providerOrderId,
      amountMinor: payment.amountMinor,
      currency: payment.currency,
      orderNumber: order.orderNumber,
      trackingToken: order.trackingToken,
    };
  }

  async verifyRazorpaySignature(dto: VerifyRazorpayPaymentDto) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber: dto.orderNumber },
      include: { payments: { where: { providerOrderId: dto.razorpayOrderId } } },
    });

    if (!order) throw new NotFoundException('Order not found');
    if (order.trackingToken !== dto.trackingToken) {
      throw new ForbiddenException('Invalid tracking token');
    }

    const payment = order.payments[0];
    if (!payment) {
      throw new BadRequestException('Payment session not found for this order');
    }

    const signedPayload = `${dto.razorpayOrderId}|${dto.razorpayPaymentId}`;
    const valid = verifyHmacSha256Hex(signedPayload, this.getKeySecret(), dto.razorpaySignature);
    if (!valid) {
      throw new UnauthorizedException('Invalid Razorpay payment signature');
    }

    return this.markPaymentCapturedIdempotently({
      providerOrderId: dto.razorpayOrderId,
      providerPaymentId: dto.razorpayPaymentId,
      amountMinor: payment.amountMinor,
      source: 'CLIENT_SIGNATURE_VERIFY',
      rawPayload: dto as unknown as Record<string, unknown>,
    });
  }

  async handleRazorpayWebhook(rawBody: Buffer, signature: string, eventIdHeader?: string) {
    if (!signature) {
      throw new UnauthorizedException('Missing x-razorpay-signature header');
    }

    const valid = verifyHmacSha256Hex(rawBody, this.getWebhookSecret(), signature);
    if (!valid) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>;
    } catch {
      throw new BadRequestException('Invalid JSON webhook body');
    }

    const eventType = String(payload.event || 'unknown');
    const entity = (payload as { payload?: { payment?: { entity?: Record<string, unknown> } } })
      ?.payload?.payment?.entity;

    const providerOrderId = entity?.order_id ? String(entity.order_id) : undefined;
    const providerPaymentId = entity?.id ? String(entity.id) : undefined;
    const amountMinor = entity?.amount ? Number(entity.amount) : undefined;
    const eventId =
      eventIdHeader ||
      (payload.id ? String(payload.id) : null) ||
      `${eventType}:${providerOrderId || 'none'}:${providerPaymentId || 'none'}`;

    const existingEvent = await this.prisma.paymentWebhookEvent.findUnique({
      where: { providerEventId: eventId },
    });

    if (existingEvent) {
      return { ok: true, deduplicated: true, eventId };
    }

    await this.prisma.paymentWebhookEvent.create({
      data: {
        provider: 'RAZORPAY',
        providerEventId: eventId,
        eventType,
        payloadJson: payload as Prisma.InputJsonValue,
      },
    });

    if (eventType === 'payment.captured' && providerOrderId && providerPaymentId) {
      await this.markPaymentCapturedIdempotently({
        providerOrderId,
        providerPaymentId,
        amountMinor,
        source: 'RAZORPAY_WEBHOOK',
        rawPayload: payload,
      });
    } else if (eventType === 'payment.failed' && providerOrderId) {
      await this.markPaymentFailed(providerOrderId, providerPaymentId, payload);
    }

    return { ok: true, deduplicated: false, eventId, eventType };
  }

  async markPaymentCapturedIdempotently(input: {
    providerOrderId: string;
    providerPaymentId: string;
    amountMinor?: number;
    source: string;
    rawPayload: Record<string, unknown>;
  }) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { providerOrderId: input.providerOrderId },
        include: { order: true },
      });

      if (!payment) {
        throw new NotFoundException('Payment record not found');
      }

      if (input.amountMinor !== undefined && input.amountMinor !== payment.amountMinor) {
        throw new BadRequestException('Captured amount does not match authoritative order total');
      }

      if (payment.status === PaymentStatus.CAPTURED) {
        return { ok: true, alreadyCaptured: true, orderNumber: payment.order.orderNumber };
      }

      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.CAPTURED,
          providerPaymentId: input.providerPaymentId,
          verifiedAt: new Date(),
          rawPayloadJson: input.rawPayload as Prisma.InputJsonValue,
        },
      });

      const nextOrderStatus =
        payment.order.status === OrderStatus.PENDING_PAYMENT ||
        payment.order.status === OrderStatus.PAYMENT_FAILED
          ? OrderStatus.PLACED
          : payment.order.status;

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: PaymentStatus.CAPTURED,
          status: nextOrderStatus,
          placedAt: payment.order.placedAt ?? new Date(),
        },
      });

      if (payment.order.couponCode) {
        await tx.coupon.updateMany({
          where: { code: payment.order.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      await tx.auditLog.create({
        data: {
          action: 'PAYMENT_CAPTURED',
          entityType: 'Order',
          entityId: payment.orderId,
          metadataJson: {
            source: input.source,
            providerOrderId: input.providerOrderId,
            providerPaymentId: input.providerPaymentId,
          },
        },
      });

      return { ok: true, alreadyCaptured: false, orderNumber: payment.order.orderNumber };
    });
  }

  private async markPaymentFailed(
    providerOrderId: string,
    providerPaymentId: string | undefined,
    rawPayload: Record<string, unknown>,
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { providerOrderId },
      include: { order: true },
    });
    if (!payment || payment.status === PaymentStatus.CAPTURED) return;

    await this.prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        providerPaymentId: providerPaymentId ?? payment.providerPaymentId,
        rawPayloadJson: rawPayload as Prisma.InputJsonValue,
      },
    });

    if (payment.order.status === OrderStatus.PENDING_PAYMENT) {
      await this.prisma.order.update({
        where: { id: payment.orderId },
        data: {
          paymentStatus: PaymentStatus.FAILED,
          status: OrderStatus.PAYMENT_FAILED,
        },
      });
    }

    await this.auditLogs.log({
      action: 'PAYMENT_FAILED',
      entityType: 'Order',
      entityId: payment.orderId,
      metadata: { providerOrderId, providerPaymentId },
    });
  }

  async retryPayment(orderNumber: string, trackingToken: string) {
    const order = await this.prisma.order.findUnique({ where: { orderNumber } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.trackingToken !== trackingToken) {
      throw new ForbiddenException('Invalid tracking token');
    }
    if (
      order.status !== OrderStatus.PENDING_PAYMENT &&
      order.status !== OrderStatus.PAYMENT_FAILED
    ) {
      throw new BadRequestException('Order is not awaiting payment');
    }

    await this.prisma.order.update({
      where: { id: order.id },
      data: { status: OrderStatus.PENDING_PAYMENT, paymentStatus: PaymentStatus.PENDING },
    });

    return this.createPaymentSessionForOrder(order);
  }
}

@ApiTags('payments')
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('razorpay/verify')
  @HttpCode(HttpStatus.OK)
  verify(@Body() dto: VerifyRazorpayPaymentDto) {
    return this.paymentsService.verifyRazorpaySignature(dto);
  }

  @Post('orders/:orderNumber/retry')
  @HttpCode(HttpStatus.OK)
  retry(@Param('orderNumber') orderNumber: string, @Body() dto: RetryPaymentDto) {
    return this.paymentsService.retryPayment(orderNumber, dto.trackingToken);
  }

  @Post('webhook/razorpay')
  @HttpCode(HttpStatus.OK)
  webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
    @Headers('x-razorpay-event-id') eventId?: string,
  ) {
    const rawBody = req.rawBody ?? Buffer.from(JSON.stringify(req.body ?? {}), 'utf8');
    return this.paymentsService.handleRazorpayWebhook(rawBody, signature, eventId);
  }
}

@Module({
  controllers: [PaymentsController],
  providers: [PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
