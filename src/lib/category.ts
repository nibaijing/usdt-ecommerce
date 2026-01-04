import { prisma } from './prisma';
import { Category } from '@/types';

export class CategoryService {
  // 获取所有分类
  static async getCategories(): Promise<Category[]> {
    const categories = await prisma.category.findMany({
      where: {
        isActive: true,
      },
      include: {
        products: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
        },
      },
      orderBy: {
        sortOrder: 'asc',
      },
    });

    return categories.map(category => ({
      ...category,
      productCount: category.products.length,
    }));
  }

  // 根据ID获取分类
  static async getCategoryById(id: string): Promise<Category | null> {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        products: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!category) {
      return null;
    }

    return {
      ...category,
      productCount: category.products.length,
    };
  }

  // 根据slug获取分类
  static async getCategoryBySlug(slug: string): Promise<Category | null> {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: {
            isActive: true,
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!category) {
      return null;
    }

    return {
      ...category,
      productCount: category.products.length,
    };
  }

  // 创建分类
  static async createCategory(data: Omit<Category, 'id' | 'createdAt' | 'updatedAt' | 'products' | 'productCount'>): Promise<Category> {
    const category = await prisma.category.create({
      data,
    });

    return {
      ...category,
      products: [],
      productCount: 0,
    };
  }

  // 更新分类
  static async updateCategory(id: string, data: Partial<Omit<Category, 'id' | 'createdAt' | 'updatedAt' | 'products' | 'productCount'>>): Promise<Category> {
    const category = await prisma.category.update({
      where: { id },
      data,
    });

    return {
      ...category,
      products: [],
      productCount: 0,
    };
  }

  // 删除分类
  static async deleteCategory(id: string): Promise<void> {
    // 检查是否有商品使用此分类
    const productCount = await prisma.product.count({
      where: { categoryId: id },
    });

    if (productCount > 0) {
      throw new Error('Cannot delete category with existing products');
    }

    await prisma.category.delete({
      where: { id },
    });
  }

  // 获取分类及其商品
  static async getCategoryWithProducts(slug: string, page = 1, limit = 20): Promise<Category & { products: any[] }> {
    const category = await prisma.category.findUnique({
      where: { slug },
      include: {
        products: {
          where: {
            isActive: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
          skip: (page - 1) * limit,
          take: limit,
        },
      },
    });

    if (!category) {
      throw new Error('Category not found');
    }

    return category;
  }
}