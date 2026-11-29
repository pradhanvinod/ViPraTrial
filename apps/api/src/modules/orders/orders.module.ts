import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  forwardRef,
  Get,
  Inject,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { FulfilmentType, OrderStatus, Prisma, UserRole } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  canTransitionOrderStatus,
  OrderStatus as SharedOrderStatus,
} from '@pradhans-cafe/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { generateOpaqueToken } from '../../common/crypto.util';
import { AuthGuard, OptionalAuthGuard, RequestWithUser } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.module';
import { BusinessSettingsModule, BusinessSettingsService } from '../business-settings/business-settings.module';
import { CouponsModule, CouponsService } from '../coupons/coupons.module';
import { PaymentsService, PaymentsModule } from '../payments/payments.module';

export class QuoteItemDto {
  @IsString()
  productId!: string;

  @IsInt()
  @Min(1)
  @Max(20)
  quantity!: number;

  @IsArray()
  @IsString({ each: true })
  modifierOptionIds!: string[];
}

export class OrderQuoteDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => QuoteItemDto)
  items!: QuoteItemDto[];

  @IsOptional()
  @IsString()
  couponCode?: string;

  @IsEnum(FulfilmentType)
  fulfilmentType!: FulfilmentType;
}

export class CreateOrderDto extends OrderQuoteDto {
  @IsString()
  @MinLength(2)
  customerName!: string;

  @IsString()
  @MinLength(7)
  customerPhone!: string;

  @IsEmail()
  customerEmail!: string;

  @IsOptional()
  @IsString()
  deliveryAddress?: string;

  @IsOptional()
  @IsString()
  tableNumber?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsString()
  @MinLength(8)
  idempotencyKey!: string;
}

class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status!: OrderStatus;

  @IsOptional()
  @IsString()
  reason?: string;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: BusinessSettingsService,
    private readonly couponsService: CouponsService,
    private readonly auditLogs: AuditLogsService,
    @Inject(forwardRef(() => PaymentsService))
    private readonly paymentsService: PaymentsService,
  ) {}

  async calculateQuote(dto: OrderQuoteDto) {
    const settings = await this.settingsService.getOrCreateDefault();

    if (!settings.supportedFulfilments.includes(dto.fulfilmentType)) {
      throw new BadRequestException(`Fulfilment type ${dto.fulfilmentType} is currently unavailable`);
    }

    const productIds = [...new Set(dto.items.map((i) => i.productId))];
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true, archivedAt: null },
      include: {
        modifierGroups: {
          include: { options: { where: { isAvailable: true } } },
        },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    const lines = [];
    let subtotalMinor = 0;

    for (const item of dto.items) {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new BadRequestException(`Product ${item.productId} does not exist or is inactive`);
      }
      if (!product.isAvailable) {
        throw new BadRequestException(`Product "${product.name}" is currently out of stock`);
      }

      const uniqueOptionIds = [...new Set(item.modifierOptionIds || [])];
      const optionIdToGroup = new Map<
        string,
        { groupId: string; groupName: string; name: string; priceDeltaMinor: number }
      >();

      for (const group of product.modifierGroups) {
        for (const opt of group.options) {
          optionIdToGroup.set(opt.id, {
            groupId: group.id,
            groupName: group.name,
            name: opt.name,
            priceDeltaMinor: opt.priceDeltaMinor,
          });
        }
      }

      for (const optId of uniqueOptionIds) {
        if (!optionIdToGroup.has(optId)) {
          throw new BadRequestException(
            `Invalid or unavailable modifier option (${optId}) for "${product.name}"`,
          );
        }
      }

      // Validate per-group min/max constraints
      for (const group of product.modifierGroups) {
        const selectedInGroup = uniqueOptionIds.filter(
          (id) => optionIdToGroup.get(id)?.groupId === group.id,
        );
        const minRequired = Math.max(group.minSelect, group.required ? 1 : 0);
        if (selectedInGroup.length < minRequired) {
          throw new BadRequestException(
            `"${group.name}" requires at least ${minRequired} selection(s) for "${product.name}"`,
          );
        }
        if (selectedInGroup.length > group.maxSelect) {
          throw new BadRequestException(
            `"${group.name}" allows at most ${group.maxSelect} selection(s) for "${product.name}"`,
          );
        }
      }

      const selectedModifiers = uniqueOptionIds.map((id) => {
        const opt = optionIdToGroup.get(id)!;
        return {
          id,
          groupName: opt.groupName,
          name: opt.name,
          priceDeltaMinor: opt.priceDeltaMinor,
        };
      });

      const modifierDeltaMinor = selectedModifiers.reduce((acc, m) => acc + m.priceDeltaMinor, 0);
      const unitPriceMinor = product.basePriceMinor + modifierDeltaMinor;
      const lineTotalMinor = unitPriceMinor * item.quantity;
      subtotalMinor += lineTotalMinor;

      lines.push({
        productId: product.id,
        productName: product.name,
        quantity: item.quantity,
        unitBaseMinor: product.basePriceMinor,
        modifierDeltaMinor,
        unitPriceMinor,
        lineTotalMinor,
        selectedModifiers,
      });
    }

    if (
      dto.fulfilmentType === FulfilmentType.DELIVERY &&
      subtotalMinor < settings.minDeliveryOrderMinor
    ) {
      throw new BadRequestException(
        `Minimum order for delivery is ${(settings.minDeliveryOrderMinor / 100).toFixed(2)} ${settings.currency}`,
      );
    }

    let discountMinor = 0;
    let appliedCoupon: { id: string; code: string; type: string; value: number } | null = null;
    if (dto.couponCode && dto.couponCode.trim().length > 0) {
      const couponResult = await this.couponsService.validateAndComputeDiscount(
        dto.couponCode,
        subtotalMinor,
      );
      discountMinor = couponResult.discountMinor;
      appliedCoupon = {
        id: couponResult.coupon.id,
        code: couponResult.coupon.code,
        type: couponResult.coupon.type,
        value: couponResult.coupon.value,
      };
    }

    const taxableMinor = Math.max(0, subtotalMinor - discountMinor);
    const taxMinor = Math.round((taxableMinor * settings.taxRateBps) / 10000);

    let feeMinor = 0;
    if (dto.fulfilmentType === FulfilmentType.PICKUP) {
      feeMinor = settings.packagingFeeMinor;
    } else if (dto.fulfilmentType === FulfilmentType.DELIVERY) {
      feeMinor = settings.packagingFeeMinor + settings.deliveryFeeMinor;
    }

    const totalMinor = taxableMinor + taxMinor + feeMinor;

    return {
      currency: settings.currency,
      lines,
      subtotalMinor,
      discountMinor,
      taxMinor,
      feeMinor,
      totalMinor,
      appliedCoupon: appliedCoupon
        ? { code: appliedCoupon.code, type: appliedCoupon.type, value: appliedCoupon.value }
        : null,
      _couponId: appliedCoupon?.id ?? null,
    };
  }

  async createOrder(dto: CreateOrderDto, userId?: string) {
    if (dto.fulfilmentType === FulfilmentType.DELIVERY && !dto.deliveryAddress?.trim()) {
      throw new BadRequestException('Delivery address is required for delivery orders');
    }

    const existingByIdempotency = await this.prisma.order.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
      include: { items: true, payments: true },
    });

    if (existingByIdempotency) {
      const latestPayment = existingByIdempotency.payments[0];
      return {
        order: existingByIdempotency,
        paymentSession: latestPayment
          ? this.paymentsService.buildClientSessionPayload(existingByIdempotency, latestPayment)
          : null,
        deduplicated: true,
      };
    }

    const quote = await this.calculateQuote(dto);
    const orderNumber = `PC-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
    const trackingToken = generateOpaqueToken(16);

    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        trackingToken,
        userId: userId ?? null,
        customerName: dto.customerName.trim(),
        customerPhone: dto.customerPhone.trim(),
        customerEmail: dto.customerEmail.trim().toLowerCase(),
        fulfilmentType: dto.fulfilmentType,
        deliveryAddress: dto.deliveryAddress?.trim() || null,
        tableNumber: dto.tableNumber?.trim() || null,
        status: OrderStatus.PENDING_PAYMENT,
        subtotalMinor: quote.subtotalMinor,
        discountMinor: quote.discountMinor,
        taxMinor: quote.taxMinor,
        feeMinor: quote.feeMinor,
        totalMinor: quote.totalMinor,
        currency: quote.currency,
        couponCode: quote.appliedCoupon?.code ?? null,
        idempotencyKey: dto.idempotencyKey,
        notes: dto.notes?.trim() || null,
        items: {
          create: quote.lines.map((line) => ({
            productId: line.productId,
            productNameSnapshot: line.productName,
            quantity: line.quantity,
            unitBaseMinor: line.unitBaseMinor,
            modifierDeltaMinor: line.modifierDeltaMinor,
            unitPriceMinor: line.unitPriceMinor,
            lineTotalMinor: line.lineTotalMinor,
            modifiersSnapshotJson: line.selectedModifiers as unknown as Prisma.InputJsonValue,
          })),
        },
      },
      include: { items: true },
    });

    const paymentSession = await this.paymentsService.createPaymentSessionForOrder(order);

    return {
      order,
      paymentSession,
      deduplicated: false,
    };
  }

  async getOrderForTracking(
    orderNumber: string,
    trackingToken?: string,
    currentUser?: { id: string; role: UserRole },
  ) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: {
            id: true,
            provider: true,
            providerOrderId: true,
            amountMinor: true,
            currency: true,
            status: true,
            verifiedAt: true,
          },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    const isStaff =
      currentUser &&
      (currentUser.role === UserRole.ADMIN ||
        currentUser.role === UserRole.MANAGER ||
        currentUser.role === UserRole.STAFF);
    const isOwner = currentUser && order.userId && order.userId === currentUser.id;
    const hasValidToken = trackingToken && trackingToken === order.trackingToken;

    if (!isStaff && !isOwner && !hasValidToken) {
      throw new ForbiddenException('Valid tracking token or account authorization required');
    }

    return order;
  }

  listAdminOrders(status?: OrderStatus) {
    return this.prisma.order.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        items: true,
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { status: true, providerOrderId: true, providerPaymentId: true },
        },
      },
    });
  }

  async transitionStatus(
    id: string,
    targetStatus: OrderStatus,
    actorId: string,
    reason?: string,
  ) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');

    if (
      !canTransitionOrderStatus(
        order.status as unknown as SharedOrderStatus,
        targetStatus as unknown as SharedOrderStatus,
      )
    ) {
      throw new BadRequestException(
        `Invalid order status transition from ${order.status} to ${targetStatus}`,
      );
    }

    const updated = await this.prisma.order.update({
      where: { id },
      data: {
        status: targetStatus,
        cancellationReason:
          targetStatus === OrderStatus.CANCELLED ? reason?.trim() || 'Cancelled by staff' : undefined,
        completedAt: targetStatus === OrderStatus.COMPLETED ? new Date() : undefined,
      },
      include: { items: true },
    });

    await this.auditLogs.log({
      actorId,
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: order.id,
      metadata: { from: order.status, to: targetStatus, reason },
    });

    return updated;
  }
}

@ApiTags('orders')
@Controller()
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('orders/quote')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  async quote(@Body() dto: OrderQuoteDto) {
    const res = await this.ordersService.calculateQuote(dto);
    return {
      currency: res.currency,
      lines: res.lines,
      subtotalMinor: res.subtotalMinor,
      discountMinor: res.discountMinor,
      taxMinor: res.taxMinor,
      feeMinor: res.feeMinor,
      totalMinor: res.totalMinor,
      appliedCoupon: res.appliedCoupon,
    };
  }

  @Post('orders')
  @UseGuards(OptionalAuthGuard)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  create(@Body() dto: CreateOrderDto, @Req() req: RequestWithUser) {
    return this.ordersService.createOrder(dto, req.user?.id);
  }

  @Get('orders/:orderNumber')
  @UseGuards(OptionalAuthGuard)
  getOrder(
    @Param('orderNumber') orderNumber: string,
    @Query('token') token: string | undefined,
    @Req() req: RequestWithUser,
  ) {
    return this.ordersService.getOrderForTracking(orderNumber, token, req.user);
  }

  @Get('admin/orders')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
  listAdmin(@Query('status') status?: OrderStatus) {
    return this.ordersService.listAdminOrders(status);
  }

  @Patch('admin/orders/:id/status')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
    @Req() req: RequestWithUser,
  ) {
    return this.ordersService.transitionStatus(id, dto.status, req.user!.id, dto.reason);
  }
}

@Module({
  imports: [
    BusinessSettingsModule,
    CouponsModule,
    forwardRef(() => PaymentsModule),
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
  exports: [OrdersService],
})
export class OrdersModule {}
