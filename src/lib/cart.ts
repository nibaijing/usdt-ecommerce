import { prisma } from './prisma';
import { CartItem, Cart } from '@/types';

export class CartService {
  // 获取用户购物车
  static async getCart(userId: string): Promise<Cart> {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: {
          include: {
            category: true,
          },
        },
      },
    });

    // 计算价格
    let subtotal = 0;
    let itemCount = 0;

    for (const item of cartItems) {
      subtotal += Number(item.product.price) * item.quantity;
      itemCount += item.quantity;
    }

    // 税费计算（假设10%）
    const taxAmount = subtotal * 0.1;
    
    // 运费计算（假设超过100美元免运费）
    const shippingAmount = subtotal >= 100 ? 0 : 10;
    
    // 折扣（暂时为0）
    const discountAmount = 0;
    
    const totalAmount = subtotal + taxAmount + shippingAmount - discountAmount;

    return {
      items: cartItems,
      subtotal,
      taxAmount,
      shippingAmount,
      discountAmount,
      totalAmount,
      itemCount,
    };
  }

  // 添加商品到购物车
  static async addToCart(userId: string, productId: string, quantity = 1): Promise<Cart> {
    // 检查商品是否存在且有效
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || !product.isActive) {
      throw new Error('Product not found or not available');
    }

    // 检查库存
    if (product.trackStock && product.stock < quantity) {
      throw new Error('Insufficient stock');
    }

    // 检查购物车中是否已存在该商品
    const existingCartItem = await prisma.cartItem.findUnique({
      where: {
        userId_productId: {
          userId,
          productId,
        },
      },
    });

    if (existingCartItem) {
      // 更新数量
      const newQuantity = existingCartItem.quantity + quantity;
      
      // 再次检查库存
      if (product.trackStock && product.stock < newQuantity) {
        throw new Error('Insufficient stock');
      }

      await prisma.cartItem.update({
        where: { id: existingCartItem.id },
        data: { quantity: newQuantity },
      });
    } else {
      // 创建新的购物车项
      await prisma.cartItem.create({
        data: {
          userId,
          productId,
          quantity,
        },
      });
    }

    return this.getCart(userId);
  }

  // 更新购物车商品数量
  static async updateCartItem(userId: string, productId: string, quantity: number): Promise<Cart> {
    if (quantity <= 0) {
      return this.removeFromCart(userId, productId);
    }

    // 检查商品是否存在
    const product = await prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product || !product.isActive) {
      throw new Error('Product not found or not available');
    }

    // 检查库存
    if (product.trackStock && product.stock < quantity) {
      throw new Error('Insufficient stock');
    }

    // 更新数量
    await prisma.cartItem.updateMany({
      where: {
        userId,
        productId,
      },
      data: { quantity },
    });

    return this.getCart(userId);
  }

  // 从购物车移除商品
  static async removeFromCart(userId: string, productId: string): Promise<Cart> {
    await prisma.cartItem.deleteMany({
      where: {
        userId,
        productId,
      },
    });

    return this.getCart(userId);
  }

  // 清空购物车
  static async clearCart(userId: string): Promise<void> {
    await prisma.cartItem.deleteMany({
      where: { userId },
    });
  }

  // 获取购物车商品数量
  static async getCartItemCount(userId: string): Promise<number> {
    const result = await prisma.cartItem.aggregate({
      where: { userId },
      _sum: {
        quantity: true,
      },
    });

    return result._sum.quantity || 0;
  }

  // 验证购物车商品库存
  static async validateCart(userId: string): Promise<{ valid: boolean; invalidItems: string[] }> {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: true,
      },
    });

    const invalidItems: string[] = [];

    for (const item of cartItems) {
      const product = item.product;
      
      // 检查商品是否有效
      if (!product.isActive) {
        invalidItems.push(product.name);
        continue;
      }

      // 检查库存
      if (product.trackStock && product.stock < item.quantity) {
        invalidItems.push(product.name);
      }
    }

    return {
      valid: invalidItems.length === 0,
      invalidItems,
    };
  }

  // 将购物车转换为订单项
  static async convertCartToOrderItems(userId: string): Promise<any[]> {
    const cartItems = await prisma.cartItem.findMany({
      where: { userId },
      include: {
        product: true,
      },
    });

    return cartItems.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      price: item.product.price,
      productName: item.product.name,
      productImage: item.product.image,
    }));
  }
}