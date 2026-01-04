import { prisma } from './prisma';
import { Product, Category, ProductFilter, PaginatedResponse } from '@/types';

export class ProductService {
  // 获取所有商品
  static async getProducts(filter: ProductFilter = {}, page = 1, limit = 20): Promise<PaginatedResponse<Product>> {
    const where: any = {
      isActive: true,
    };

    // 分类筛选
    if (filter.categoryId) {
      where.categoryId = filter.categoryId;
    }

    // 价格筛选
    if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
      where.price = {};
      if (filter.minPrice !== undefined) {
        where.price.gte = filter.minPrice;
      }
      if (filter.maxPrice !== undefined) {
        where.price.lte = filter.maxPrice;
      }
    }

    // 标签筛选
    if (filter.tags && filter.tags.length > 0) {
      where.tags = {
        hasSome: filter.tags,
      };
    }

    // 精选商品
    if (filter.isFeatured !== undefined) {
      where.isFeatured = filter.isFeatured;
    }

    // 搜索
    if (filter.search) {
      where.OR = [
        { name: { contains: filter.search, mode: 'insensitive' } },
        { description: { contains: filter.search, mode: 'insensitive' } },
        { shortDesc: { contains: filter.search, mode: 'insensitive' } },
        { sku: { contains: filter.search, mode: 'insensitive' } },
        { tags: { hasSome: [filter.search] } },
      ];
    }

    // 排序
    const orderBy: any = {};
    if (filter.sortBy) {
      orderBy[filter.sortBy] = filter.sortOrder || 'asc';
    } else {
      orderBy.createdAt = 'desc';
    }

    // 获取总数
    const total = await prisma.product.count({ where });

    // 获取商品列表
    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };
  }

  // 根据ID获取商品
  static async getProductById(id: string): Promise<Product | null> {
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
      },
    });

    return product;
  }

  // 根据slug获取商品
  static async getProductBySlug(slug: string): Promise<Product | null> {
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        category: true,
      },
    });

    return product;
  }

  // 根据SKU获取商品
  static async getProductBySku(sku: string): Promise<Product | null> {
    const product = await prisma.product.findUnique({
      where: { sku },
      include: {
        category: true,
      },
    });

    return product;
  }

  // 创建商品
  static async createProduct(data: Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'category'>): Promise<Product> {
    const product = await prisma.product.create({
      data: {
        ...data,
        price: Number(data.price),
        comparePrice: data.comparePrice ? Number(data.comparePrice) : null,
        cost: data.cost ? Number(data.cost) : null,
        weight: data.weight ? Number(data.weight) : null,
      },
      include: {
        category: true,
      },
    });

    return product;
  }

  // 更新商品
  static async updateProduct(id: string, data: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt' | 'category'>>): Promise<Product> {
    const updateData: any = { ...data };

    // 转换数字字段
    if (data.price !== undefined) {
      updateData.price = Number(data.price);
    }
    if (data.comparePrice !== undefined) {
      updateData.comparePrice = data.comparePrice ? Number(data.comparePrice) : null;
    }
    if (data.cost !== undefined) {
      updateData.cost = data.cost ? Number(data.cost) : null;
    }
    if (data.weight !== undefined) {
      updateData.weight = data.weight ? Number(data.weight) : null;
    }

    const product = await prisma.product.update({
      where: { id },
      data: updateData,
      include: {
        category: true,
      },
    });

    return product;
  }

  // 删除商品
  static async deleteProduct(id: string): Promise<void> {
    await prisma.product.delete({
      where: { id },
    });
  }

  // 获取精选商品
  static async getFeaturedProducts(limit = 8): Promise<Product[]> {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        isFeatured: true,
      },
      include: {
        category: true,
      },
      orderBy: {
        sortOrder: 'asc',
      },
      take: limit,
    });

    return products;
  }

  // 获取相关商品
  static async getRelatedProducts(productId: string, limit = 4): Promise<Product[]> {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { categoryId: true, tags: true },
    });

    if (!product) {
      return [];
    }

    const products = await prisma.product.findMany({
      where: {
        id: { not: productId },
        categoryId: product.categoryId,
        isActive: true,
      },
      include: {
        category: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });

    return products;
  }

  // 搜索商品
  static async searchProducts(query: string, limit = 10): Promise<Product[]> {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { description: { contains: query, mode: 'insensitive' } },
          { shortDesc: { contains: query, mode: 'insensitive' } },
          { sku: { contains: query, mode: 'insensitive' } },
          { tags: { hasSome: [query] } },
        ],
      },
      include: {
        category: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });

    return products;
  }

  // 更新库存
  static async updateStock(productId: string, quantity: number, type: 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT' | 'RETURN', reason?: string, orderId?: string): Promise<void> {
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    const newStock = product.stock + quantity;

    if (newStock < 0) {
      throw new Error('Insufficient stock');
    }

    // 更新商品库存
    await prisma.product.update({
      where: { id: productId },
      data: { stock: newStock },
    });

    // 记录库存变动
    await prisma.stockLog.create({
      data: {
        productId,
        quantity,
        type,
        reason,
        orderId,
      },
    });
  }

  // 获取库存日志
  static async getStockLogs(productId: string): Promise<any[]> {
    const logs = await prisma.stockLog.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });

    return logs;
  }

  // 检查库存
  static async checkStock(productId: string, quantity: number): Promise<boolean> {
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { stock: true, trackStock: true },
    });

    if (!product) {
      return false;
    }

    if (!product.trackStock) {
      return true;
    }

    return product.stock >= quantity;
  }

  // 获取低库存商品
  static async getLowStockProducts(): Promise<Product[]> {
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        trackStock: true,
        stock: { lte: prisma.product.fields.minStock },
      },
      include: {
        category: true,
      },
      orderBy: {
        stock: 'asc',
      },
    });

    return products;
  }
}