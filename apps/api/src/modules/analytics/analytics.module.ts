import { Controller, Get, Injectable, Module, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { OrderStatus, PaymentStatus, UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthGuard } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary() {
    const [paidOrders, cancelledCount, pendingOrders, reservationsSummary, topItems] =
      await Promise.all([
        this.prisma.order.findMany({
          where: {
            paymentStatus: PaymentStatus.CAPTURED,
            status: { not: OrderStatus.CANCELLED },
          },
          select: {
            subtotalMinor: true,
            discountMinor: true,
            taxMinor: true,
            feeMinor: true,
            totalMinor: true,
          },
        }),
        this.prisma.order.count({
          where: { status: OrderStatus.CANCELLED },
        }),
        this.prisma.order.count({
          where: {
            status: {
              in: [OrderStatus.PLACED, OrderStatus.ACCEPTED, OrderStatus.PREPARING, OrderStatus.READY],
            },
          },
        }),
        this.prisma.reservation.groupBy({
          by: ['status'],
          _count: { id: true },
        }),
        this.prisma.orderItem.groupBy({
          by: ['productNameSnapshot'],
          _sum: { quantity: true, lineTotalMinor: true },
          orderBy: { _sum: { quantity: 'desc' } },
          take: 5,
        }),
      ]);

    const orderCount = paidOrders.length;
    const grossSalesMinor = paidOrders.reduce((acc, o) => acc + o.totalMinor, 0);
    const netSalesMinor = paidOrders.reduce(
      (acc, o) => acc + (o.subtotalMinor - o.discountMinor),
      0,
    );
    const averageOrderValueMinor = orderCount > 0 ? Math.round(grossSalesMinor / orderCount) : 0;

    return {
      grossSalesMinor,
      netSalesMinor,
      paidOrderCount: orderCount,
      averageOrderValueMinor,
      activeKitchenOrdersCount: pendingOrders,
      cancelledOrderCount: cancelledCount,
      reservationsByStatus: reservationsSummary.map((r) => ({
        status: r.status,
        count: r._count.id,
      })),
      popularProducts: topItems.map((item) => ({
        name: item.productNameSnapshot,
        quantitySold: item._sum.quantity ?? 0,
        revenueMinor: item._sum.lineTotalMinor ?? 0,
      })),
    };
  }
}

@ApiTags('admin/analytics')
@Controller('admin/analytics')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get()
  getSummary() {
    return this.analyticsService.getSummary();
  }
}

@Module({
  controllers: [AnalyticsController],
  providers: [AnalyticsService],
  exports: [AnalyticsService],
})
export class AnalyticsModule {}
