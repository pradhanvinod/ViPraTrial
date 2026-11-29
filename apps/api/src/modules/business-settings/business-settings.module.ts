import {
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { FulfilmentType, Prisma, UserRole } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthGuard, RequestWithUser } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.module';

class UpdateBusinessSettingsDto {
  @IsOptional()
  @IsString()
  cafeName?: string;

  @IsOptional()
  @IsString()
  tagline?: string;

  @IsOptional()
  @IsBoolean()
  isPlaceholderBranding?: boolean;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  timezone?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(5000)
  taxRateBps?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  packagingFeeMinor?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  deliveryFeeMinor?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  minDeliveryOrderMinor?: number;

  @IsOptional()
  @IsArray()
  @IsEnum(FulfilmentType, { each: true })
  supportedFulfilments?: FulfilmentType[];

  @IsOptional()
  @IsObject()
  openingHoursJson?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  heroHeadline?: string;

  @IsOptional()
  @IsString()
  heroSubheadline?: string;

  @IsOptional()
  @IsString()
  storySummary?: string;

  @IsOptional()
  @IsInt()
  @Min(15)
  @Max(240)
  reservationSlotMinutes?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(500)
  reservationMaxCapacity?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  reservationMaxPartySize?: number;

  @IsOptional()
  @IsBoolean()
  reservationAutoConfirm?: boolean;
}

@Injectable()
export class BusinessSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async getOrCreateDefault() {
    const existing = await this.prisma.businessSettings.findUnique({ where: { id: 'default' } });
    if (existing) return existing;

    return this.prisma.businessSettings.create({
      data: {
        id: 'default',
        openingHoursJson: {
          monday: { open: '08:00', close: '22:00' },
          tuesday: { open: '08:00', close: '22:00' },
          wednesday: { open: '08:00', close: '22:00' },
          thursday: { open: '08:00', close: '22:00' },
          friday: { open: '08:00', close: '23:00' },
          saturday: { open: '08:00', close: '23:00' },
          sunday: { open: '08:30', close: '22:00' },
        },
      },
    });
  }

  async getPublicSettings() {
    const s = await this.getOrCreateDefault();
    return {
      cafeName: s.cafeName,
      tagline: s.tagline,
      isPlaceholderBranding: s.isPlaceholderBranding,
      address: s.address,
      phone: s.phone,
      email: s.email,
      timezone: s.timezone,
      currency: s.currency,
      taxRateBps: s.taxRateBps,
      packagingFeeMinor: s.packagingFeeMinor,
      deliveryFeeMinor: s.deliveryFeeMinor,
      minDeliveryOrderMinor: s.minDeliveryOrderMinor,
      supportedFulfilments: s.supportedFulfilments,
      openingHours: s.openingHoursJson,
      heroHeadline: s.heroHeadline,
      heroSubheadline: s.heroSubheadline,
      storySummary: s.storySummary,
      reservationSlotMinutes: s.reservationSlotMinutes,
      reservationMaxCapacity: s.reservationMaxCapacity,
      reservationMaxPartySize: s.reservationMaxPartySize,
      reservationAutoConfirm: s.reservationAutoConfirm,
    };
  }

  async updateSettings(dto: UpdateBusinessSettingsDto, actorId: string) {
    await this.getOrCreateDefault();
    const updated = await this.prisma.businessSettings.update({
      where: { id: 'default' },
      data: {
        ...dto,
        openingHoursJson: dto.openingHoursJson
          ? (dto.openingHoursJson as Prisma.InputJsonValue)
          : undefined,
      },
    });

    await this.auditLogs.log({
      actorId,
      action: 'SETTINGS_UPDATED',
      entityType: 'BusinessSettings',
      entityId: 'default',
      metadata: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }
}

@ApiTags('settings')
@Controller()
export class BusinessSettingsController {
  constructor(private readonly settingsService: BusinessSettingsService) {}

  @Get('settings/public')
  getPublic() {
    return this.settingsService.getPublicSettings();
  }

  @Get('admin/settings')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  getAdmin() {
    return this.settingsService.getOrCreateDefault();
  }

  @Patch('admin/settings')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN)
  update(@Body() dto: UpdateBusinessSettingsDto, @Req() req: RequestWithUser) {
    return this.settingsService.updateSettings(dto, req.user!.id);
  }
}

@Module({
  controllers: [BusinessSettingsController],
  providers: [BusinessSettingsService],
  exports: [BusinessSettingsService],
})
export class BusinessSettingsModule {}
