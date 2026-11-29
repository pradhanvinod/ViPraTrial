import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Injectable,
  Module,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { IsOptional, IsString } from 'class-validator';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthGuard, RequestWithUser } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.module';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'model/gltf-binary',
  'model/gltf+json',
  'application/octet-stream', // some browsers send this for .glb
]);

class RegisterMediaMetadataDto {
  @IsString()
  url!: string;

  @IsOptional()
  @IsString()
  altText?: string;

  @IsOptional()
  @IsString()
  licenseNote?: string;
}

@Injectable()
export class MediaService {
  private readonly uploadDir = path.resolve(process.cwd(), 'uploads');

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {
    fs.mkdirSync(this.uploadDir, { recursive: true });
  }

  listAssets() {
    return this.prisma.mediaAsset.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async saveUploadedFile(
    file: Express.Multer.File,
    actorId: string,
    altText?: string,
    licenseNote?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    const ext = path.extname(file.originalname).toLowerCase();
    const isGlb = ext === '.glb' || ext === '.gltf';
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) && !isGlb) {
      throw new BadRequestException('Unsupported file type. Allowed: JPG, PNG, WebP, GLB, GLTF');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('File exceeds 10 MB limit');
    }

    const safeExt = ext || '.bin';
    const storageKey = `${Date.now()}-${randomUUID()}${safeExt}`;
    const dest = path.join(this.uploadDir, storageKey);
    fs.writeFileSync(dest, file.buffer);

    const baseUrl = process.env.CDN_BASE_URL || `http://localhost:${process.env.API_PORT || 4000}/uploads`;
    const url = `${baseUrl}/${storageKey}`;

    const asset = await this.prisma.mediaAsset.create({
      data: {
        storageKey,
        url,
        mimeType: isGlb ? 'model/gltf-binary' : file.mimetype,
        bytes: file.size,
        altText: altText || file.originalname,
        licenseNote: licenseNote || 'Uploaded by owner/staff',
      },
    });

    await this.auditLogs.log({
      actorId,
      action: 'MEDIA_UPLOADED',
      entityType: 'MediaAsset',
      entityId: asset.id,
      metadata: { storageKey, mimeType: asset.mimeType, bytes: asset.bytes },
    });

    return asset;
  }

  async registerExternalMedia(dto: RegisterMediaMetadataDto, actorId: string) {
    const asset = await this.prisma.mediaAsset.create({
      data: {
        storageKey: `ext-${randomUUID()}`,
        url: dto.url.trim(),
        mimeType: dto.url.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp',
        bytes: 0,
        altText: dto.altText,
        licenseNote: dto.licenseNote,
      },
    });
    await this.auditLogs.log({
      actorId,
      action: 'MEDIA_REGISTERED',
      entityType: 'MediaAsset',
      entityId: asset.id,
      metadata: { url: asset.url },
    });
    return asset;
  }
}

@ApiTags('admin/media')
@Controller('admin/media')
@UseGuards(AuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.MANAGER)
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get()
  list() {
    return this.mediaService.listAssets();
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('altText') altText: string | undefined,
    @Body('licenseNote') licenseNote: string | undefined,
    @Req() req: RequestWithUser,
  ) {
    return this.mediaService.saveUploadedFile(file, req.user!.id, altText, licenseNote);
  }

  @Post('register')
  register(@Body() dto: RegisterMediaMetadataDto, @Req() req: RequestWithUser) {
    return this.mediaService.registerExternalMedia(dto, req.user!.id);
  }
}

@Module({
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
