import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CouponType, UserRole } from '@prisma/client';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthGuard, RequestWithUser } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.module';

class CreateCouponDto {
  @IsString()
  @MinLength(2)
  code!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsEnum(CouponType)
  type!: CouponType;

  @IsInt()
  @Min(1)
  value!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  minOrderMinor?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  maxDiscountMinor?: number;

  @IsOptional()
  @IsDateString()
  startsAt?: string;

  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  usageLimit?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

class UpdateCouponDto {
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsInt()
  @Min(1)
  usageLimit?: number;
}

@Injectable()
export class CouponsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async validateAndComputeDiscount(codeRaw: string, subtotalMinor: number) {
    const code = codeRaw.trim().toUpperCase();
    const coupon = await this.prisma.coupon.findUnique({ where: { code } });
    if (!coupon || !coupon.isActive) {
      throw new BadRequestException(`Invalid or inactive coupon code: ${code}`);
    }

    const now = new Date();
    if (coupon.startsAt && coupon.startsAt > now) {
      throw new BadRequestException('This coupon is not active yet');
    }
    if (coupon.endsAt && coupon.endsAt < now) {
      throw new BadRequestException('This coupon has expired');
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new BadRequestException('Coupon usage limit has been reached');
    }
    if (subtotalMinor < coupon.minOrderMinor) {
      throw new BadRequestException(
        `Minimum order of ${(coupon.minOrderMinor / 100).toFixed(2)} required for ${code}`,
      );
    }

    let discountMinor = 0;
    if (coupon.type === CouponType.PERCENT) {
      discountMinor = Math.floor((subtotalMinor * coupon.value) / 100);
      if (coupon.maxDiscountMinor !== null) {
        discountMinor = Math.min(discountMinor, coupon.maxDiscountMinor);
      }
    } else {
      discountMinor = coupon.value;
    }

    discountMinor = Math.min(discountMinor, subtotalMinor);

    return { coupon, discountMinor };
  }

  listAll() {
    return this.prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async create(dto: CreateCouponDto, actorId: string) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.coupon.findUnique({ where: { code } });
    if (existing) throw new BadRequestException('Coupon code already exists');

    if (dto.type === CouponType.PERCENT && dto.value > 100) {
      throw new BadRequestException('Percentage discount cannot exceed 100');
    }

    const created = await this.prisma.coupon.create({
      data: {
        code,
        description: dto.description?.trim() || null,
        type: dto.type,
        value: dto.value,
        minOrderMinor: dto.minOrderMinor ?? 0,
        maxDiscountMinor: dto.maxDiscountMinor ?? null,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : null,
        usageLimit: dto.usageLimit ?? null,
        isActive: dto.isActive ?? true,
      },
    });

    await this.auditLogs.log({
      actorId,
      action: 'COUPON_CREATED',
      entityType: 'Coupon',
      entityId: created.id,
      metadata: { code: created.code, type: created.type, value: created.value },
    });

    return created;
  }

  async update(id: string, dto: UpdateCouponDto, actorId: string) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Coupon not found');

    const updated = await this.prisma.coupon.update({
      where: { id },
      data: dto,
    });

    await this.auditLogs.log({
      actorId,
      action: 'COUPON_UPDATED',
      entityType: 'Coupon',
      entityId: updated.id,
      metadata: { code: updated.code, isActive: updated.isActive },
    });

    return updated;
  }

  async remove(id: string, actorId: string) {
    const existing = await this.prisma.coupon.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Coupon not found');
    await this.prisma.coupon.delete({ where: { id } });
    await this.auditLogs.log({
      actorId,
      action: 'COUPON_DELETED',
      entityType: 'Coupon',
      entityId: id,
    });
    return { ok: true };
  }
}

@ApiTags('admin/coupons')
@Controller('admin/coupons')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Get()
  list() {
    return this.couponsService.listAll();
  }

  @Post()
  create(@Body() dto: CreateCouponDto, @Req() req: RequestWithUser) {
    return this.couponsService.create(dto, req.user!.id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateCouponDto, @Req() req: RequestWithUser) {
    return this.couponsService.update(id, dto, req.user!.id);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.couponsService.remove(id, req.user!.id);
  }
}

@Module({
  controllers: [CouponsController],
  providers: [CouponsService],
  exports: [CouponsService],
})
export class CouponsModule {}
