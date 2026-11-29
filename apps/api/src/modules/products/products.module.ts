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
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthGuard, RequestWithUser } from '../authentication/auth.guard';
import { Roles } from '../roles/roles.decorator';
import { RolesGuard } from '../roles/roles.guard';
import { AuditLogsService } from '../audit-logs/audit-logs.module';

class ModifierOptionInputDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsInt()
  priceDeltaMinor!: number;

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsInt()
  sortOrder?: number;
}

class ModifierGroupInputDto {
  @IsString()
  @MinLength(1)
  name!: string;

  @IsOptional()
  @IsBoolean()
  required?: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  minSelect?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxSelect?: number;

  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModifierOptionInputDto)
  options!: ModifierOptionInputDto[];
}

class CreateProductDto {
  @IsString()
  categoryId!: string;

  @IsString()
  @MinLength(2)
  name!: string;

  @IsString()
  @MinLength(2)
  slug!: string;

  @IsString()
  @MinLength(4)
  description!: string;

  @IsInt()
  @Min(0)
  basePriceMinor!: number;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  modelUrl?: string | null;

  @IsOptional()
  @IsString()
  posterUrl?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dietaryTags?: string[];

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ModifierGroupInputDto)
  modifierGroups?: ModifierGroupInputDto[];
}

class UpdateProductDto {
  @IsOptional()
  @IsString()
  categoryId?: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  basePriceMinor?: number;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  modelUrl?: string | null;

  @IsOptional()
  @IsString()
  posterUrl?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dietaryTags?: string[];

  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;
}

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async getPublicMenu(params?: { category?: string; search?: string; featured?: boolean }) {
    const categories = await this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        archivedAt: null,
        category: { isActive: true },
        ...(params?.category ? { category: { slug: params.category } } : {}),
        ...(params?.featured ? { isFeatured: true } : {}),
        ...(params?.search
          ? {
              OR: [
                { name: { contains: params.search, mode: 'insensitive' } },
                { description: { contains: params.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
      include: {
        category: { select: { slug: true, name: true } },
        modifierGroups: {
          orderBy: { sortOrder: 'asc' },
          include: {
            options: {
              where: { isAvailable: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });

    return {
      categories,
      products: products.map((p) => ({
        ...p,
        categorySlug: p.category.slug,
        categoryName: p.category.name,
      })),
    };
  }

  async getProductBySlug(slug: string) {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true, archivedAt: null },
      include: {
        category: { select: { slug: true, name: true } },
        modifierGroups: {
          orderBy: { sortOrder: 'asc' },
          include: {
            options: {
              where: { isAvailable: true },
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return {
      ...product,
      categorySlug: product.category.slug,
      categoryName: product.category.name,
    };
  }

  listAdminProducts() {
    return this.prisma.product.findMany({
      where: { archivedAt: null },
      orderBy: [{ createdAt: 'desc' }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        modifierGroups: {
          orderBy: { sortOrder: 'asc' },
          include: { options: { orderBy: { sortOrder: 'asc' } } },
        },
      },
    });
  }

  async createProduct(dto: CreateProductDto, actorId: string) {
    const slug = dto.slug.trim().toLowerCase();
    const existing = await this.prisma.product.findUnique({ where: { slug } });
    if (existing) throw new BadRequestException('Product slug already exists');

    const category = await this.prisma.category.findUnique({ where: { id: dto.categoryId } });
    if (!category) throw new BadRequestException('Invalid categoryId');

    const created = await this.prisma.product.create({
      data: {
        categoryId: dto.categoryId,
        name: dto.name.trim(),
        slug,
        description: dto.description.trim(),
        basePriceMinor: dto.basePriceMinor,
        imageUrl: dto.imageUrl ?? null,
        modelUrl: dto.modelUrl ?? null,
        posterUrl: dto.posterUrl ?? null,
        dietaryTags: dto.dietaryTags ?? [],
        isAvailable: dto.isAvailable ?? true,
        isFeatured: dto.isFeatured ?? false,
        modifierGroups: dto.modifierGroups
          ? {
              create: dto.modifierGroups.map((g, gi) => ({
                name: g.name.trim(),
                required: g.required ?? false,
                minSelect: g.minSelect ?? (g.required ? 1 : 0),
                maxSelect: g.maxSelect ?? 1,
                sortOrder: g.sortOrder ?? gi + 1,
                options: {
                  create: g.options.map((o, oi) => ({
                    name: o.name.trim(),
                    priceDeltaMinor: o.priceDeltaMinor,
                    isAvailable: o.isAvailable ?? true,
                    sortOrder: o.sortOrder ?? oi + 1,
                  })),
                },
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        modifierGroups: { include: { options: true } },
      },
    });

    await this.auditLogs.log({
      actorId,
      action: 'PRODUCT_CREATED',
      entityType: 'Product',
      entityId: created.id,
      metadata: { name: created.name, basePriceMinor: created.basePriceMinor },
    });

    return created;
  }

  async updateProduct(id: string, dto: UpdateProductDto, actorId: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');

    const updated = await this.prisma.product.update({
      where: { id },
      data: {
        ...dto,
        name: dto.name?.trim(),
        description: dto.description?.trim(),
      },
      include: {
        category: true,
        modifierGroups: { include: { options: true } },
      },
    });

    await this.auditLogs.log({
      actorId,
      action: 'PRODUCT_UPDATED',
      entityType: 'Product',
      entityId: updated.id,
      metadata: { updatedFields: Object.keys(dto) },
    });

    return updated;
  }

  async archiveProduct(id: string, actorId: string) {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!existing) throw new NotFoundException('Product not found');

    if (existing._count.orderItems > 0) {
      const archived = await this.prisma.product.update({
        where: { id },
        data: { isActive: false, isAvailable: false, archivedAt: new Date() },
      });
      await this.auditLogs.log({
        actorId,
        action: 'PRODUCT_ARCHIVED',
        entityType: 'Product',
        entityId: id,
      });
      return archived;
    }

    await this.prisma.product.delete({ where: { id } });
    await this.auditLogs.log({
      actorId,
      action: 'PRODUCT_DELETED',
      entityType: 'Product',
      entityId: id,
    });
    return { ok: true };
  }
}

@ApiTags('menu & products')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('menu')
  getMenu(
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('featured') featured?: string,
  ) {
    return this.productsService.getPublicMenu({
      category,
      search,
      featured: featured === 'true',
    });
  }

  @Get('products/:slug')
  getBySlug(@Param('slug') slug: string) {
    return this.productsService.getProductBySlug(slug);
  }

  @Get('admin/products')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
  listAdmin() {
    return this.productsService.listAdminProducts();
  }

  @Post('admin/products')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  create(@Body() dto: CreateProductDto, @Req() req: RequestWithUser) {
    return this.productsService.createProduct(dto, req.user!.id);
  }

  @Patch('admin/products/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER, UserRole.STAFF)
  update(@Param('id') id: string, @Body() dto: UpdateProductDto, @Req() req: RequestWithUser) {
    // Staff may toggle availability only; price/model/active edits require MANAGER or ADMIN
    if (req.user!.role === UserRole.STAFF) {
      const keys = Object.keys(dto);
      if (keys.some((k) => k !== 'isAvailable')) {
        throw new BadRequestException('Staff may only toggle product availability');
      }
    }
    return this.productsService.updateProduct(id, dto, req.user!.id);
  }

  @Delete('admin/products/:id')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(UserRole.ADMIN, UserRole.MANAGER)
  remove(@Param('id') id: string, @Req() req: RequestWithUser) {
    return this.productsService.archiveProduct(id, req.user!.id);
  }
}

@Module({
  controllers: [ProductsController],
  providers: [ProductsService],
  exports: [ProductsService],
})
export class ProductsModule {}
