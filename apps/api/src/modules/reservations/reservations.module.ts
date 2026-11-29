import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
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
import { Prisma, ReservationStatus, UserRole } from '@prisma/client';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
} from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthGuard, OptionalAuthGuard, RequestWithUser } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.module';
import { BusinessSettingsModule, BusinessSettingsService } from '../business-settings/business-settings.module';

class CreateReservationDto {
  @IsString()
  @MinLength(2)
  customerName!: string;

  @IsEmail()
  customerEmail!: string;

  @IsString()
  @MinLength(7)
  customerPhone!: string;

  @IsInt()
  @Min(1)
  @Max(50)
  partySize!: number;

  @IsDateString()
  slotStartUtc!: string;

  @IsOptional()
  @IsString()
  specialRequest?: string;
}

class UpdateReservationDto {
  @IsEnum(ReservationStatus)
  status!: ReservationStatus;

  @IsOptional()
  @IsString()
  staffNote?: string;
}

@Injectable()
export class ReservationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: BusinessSettingsService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async getAvailability(dateIso: string, partySize: number) {
    const settings = await this.settingsService.getOrCreateDefault();
    if (partySize < 1 || partySize > settings.reservationMaxPartySize) {
      throw new BadRequestException(
        `Party size must be between 1 and ${settings.reservationMaxPartySize}`,
      );
    }

    const baseDate = new Date(`${dateIso}T00:00:00.000Z`);
    if (Number.isNaN(baseDate.getTime())) {
      throw new BadRequestException('Invalid date format (expected YYYY-MM-DD)');
    }

    // Generate slots between 09:00 and 21:00 in configured intervals (offset for Asia/Kolkata +05:30 or generic UTC schedule)
    const slotDurationMs = settings.reservationSlotMinutes * 60 * 1000;
    const dayStartUtc = new Date(baseDate.getTime());
    const dayEndUtc = new Date(baseDate.getTime() + 24 * 60 * 60 * 1000);

    const [activeReservations, blackouts] = await Promise.all([
      this.prisma.reservation.findMany({
        where: {
          slotStartUtc: { gte: dayStartUtc, lt: dayEndUtc },
          status: { in: [ReservationStatus.REQUESTED, ReservationStatus.CONFIRMED] },
        },
        select: { slotStartUtc: true, slotEndUtc: true, partySize: true },
      }),
      this.prisma.reservationBlackout.findMany({
        where: {
          startUtc: { lt: dayEndUtc },
          endUtc: { gt: dayStartUtc },
        },
      }),
    ]);

    const slots: Array<{
      slotStartUtc: string;
      slotEndUtc: string;
      remainingCapacity: number;
      available: boolean;
    }> = [];

    // 10:00 to 20:30 local IST => 04:30 to 15:00 UTC
    const firstSlotOffsetMinutes = 4 * 60 + 30;
    const lastSlotOffsetMinutes = 15 * 60;
    for (
      let mins = firstSlotOffsetMinutes;
      mins <= lastSlotOffsetMinutes;
      mins += settings.reservationSlotMinutes
    ) {
      const slotStart = new Date(baseDate.getTime() + mins * 60 * 1000);
      const slotEnd = new Date(slotStart.getTime() + slotDurationMs);

      const isBlackedOut = blackouts.some(
        (b) => b.startUtc < slotEnd && b.endUtc > slotStart,
      );

      const bookedSeats = activeReservations
        .filter((r) => r.slotStartUtc < slotEnd && r.slotEndUtc > slotStart)
        .reduce((acc, r) => acc + r.partySize, 0);

      const remainingCapacity = Math.max(0, settings.reservationMaxCapacity - bookedSeats);
      const available = !isBlackedOut && remainingCapacity >= partySize;

      slots.push({
        slotStartUtc: slotStart.toISOString(),
        slotEndUtc: slotEnd.toISOString(),
        remainingCapacity,
        available,
      });
    }

    return {
      date: dateIso,
      partySize,
      maxCapacity: settings.reservationMaxCapacity,
      slotMinutes: settings.reservationSlotMinutes,
      autoConfirm: settings.reservationAutoConfirm,
      slots,
    };
  }

  async createReservation(dto: CreateReservationDto, userId?: string) {
    const settings = await this.settingsService.getOrCreateDefault();
    if (dto.partySize > settings.reservationMaxPartySize) {
      throw new BadRequestException(
        `Maximum party size is ${settings.reservationMaxPartySize} guests`,
      );
    }

    const slotStart = new Date(dto.slotStartUtc);
    if (Number.isNaN(slotStart.getTime())) {
      throw new BadRequestException('Invalid slotStartUtc timestamp');
    }
    const slotEnd = new Date(slotStart.getTime() + settings.reservationSlotMinutes * 60 * 1000);

    // Concurrency-safe capacity check using SERIALIZABLE transaction + advisory lock
    return this.prisma.$transaction(
      async (tx) => {
        const lockKey = Math.floor(slotStart.getTime() / 60000);
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(${lockKey})`;

        const blackout = await tx.reservationBlackout.findFirst({
          where: {
            startUtc: { lt: slotEnd },
            endUtc: { gt: slotStart },
          },
        });
        if (blackout) {
          throw new ConflictException(`Slot unavailable: ${blackout.reason}`);
        }

        const overlapping = await tx.reservation.findMany({
          where: {
            slotStartUtc: { lt: slotEnd },
            slotEndUtc: { gt: slotStart },
            status: { in: [ReservationStatus.REQUESTED, ReservationStatus.CONFIRMED] },
          },
          select: { partySize: true },
        });

        const bookedSeats = overlapping.reduce((acc, r) => acc + r.partySize, 0);
        if (bookedSeats + dto.partySize > settings.reservationMaxCapacity) {
          throw new ConflictException(
            'Selected time slot does not have sufficient remaining table capacity',
          );
        }

        const reservationCode = `RES-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

        return tx.reservation.create({
          data: {
            reservationCode,
            userId: userId ?? null,
            customerName: dto.customerName.trim(),
            customerEmail: dto.customerEmail.trim().toLowerCase(),
            customerPhone: dto.customerPhone.trim(),
            partySize: dto.partySize,
            slotStartUtc: slotStart,
            slotEndUtc: slotEnd,
            status: settings.reservationAutoConfirm
              ? ReservationStatus.CONFIRMED
              : ReservationStatus.REQUESTED,
            specialRequest: dto.specialRequest?.trim() || null,
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  listAdmin(status?: ReservationStatus) {
    return this.prisma.reservation.findMany({
      where: status ? { status } : undefined,
      orderBy: { slotStartUtc: 'asc' },
      take: 150,
    });
  }

  async updateStatus(id: string, dto: UpdateReservationDto, actorId: string) {
    const existing = await this.prisma.reservation.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Reservation not found');

    const updated = await this.prisma.reservation.update({
      where: { id },
      data: {
        status: dto.status,
        staffNote: dto.staffNote?.trim(),
        decidedById: actorId,
        decidedAt: new Date(),
      },
    });

    await this.auditLogs.log({
      actorId,
      action: 'RESERVATION_UPDATED',
      entityType: 'Reservation',
      entityId: id,
      metadata: { from: existing.status, to: dto.status, staffNote: dto.staffNote },
    });

    return updated;
  }
}

@ApiTags('reservations')
@Controller()
export class ReservationsController {
  constructor(private readonly reservationsService: ReservationsService) {}

  @Get('reservations/availability')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  availability(@Query('date') date: string, @Query('partySize') partySize = '2') {
    if (!date) throw new BadRequestException('Query param date (YYYY-MM-DD) is required');
    return this.reservationsService.getAvailability(date, Number(partySize));
  }

  @Post('reservations')
  @UseGuards(OptionalAuthGuard)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  create(@Body() dto: CreateReservationDto, @Req() req: RequestWithUser) {
    return this.reservationsService.createReservation(dto, req.user?.id);
  }

  @Get('admin/reservations')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
  listAdmin(@Query('status') status?: ReservationStatus) {
    return this.reservationsService.listAdmin(status);
  }

  @Patch('admin/reservations/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateReservationDto,
    @Req() req: RequestWithUser,
  ) {
    return this.reservationsService.updateStatus(id, dto, req.user!.id);
  }
}

@Module({
  imports: [BusinessSettingsModule],
  controllers: [ReservationsController],
  providers: [ReservationsService],
  exports: [ReservationsService],
})
export class ReservationsModule {}
