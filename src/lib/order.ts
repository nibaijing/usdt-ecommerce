import { prisma } from './prisma';
import { CartService } from './cart';
import { Order, OrderStatus, Address, PaginatedResponse } from '@/types';

export class OrderService {
  // 生成唯一订单号
  private static generateOrderNumber(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `ORD${timestamp}${random}`;
  }

  // 创建订单
  static async createOrder(
    userId: string,
    shippingAddress: Address,
    paymentMethod: 'USDT_ERC20' | 'USDT_TRC20',
    notes?: string
  ): Promise<Order> {
    // 验证购物车
    const cart = await CartService.getCart(userId);
    if (!cart.items || cart.items.length === 0) {
      throw new Error('Cart is empty');
    }

    // 验证库存
    const validation = await CartService.validateCart(userId);
    if (!validation.valid) {
      throw new Error(`Invalid cart items: ${validation.invalidItems.join(', ')}`);
    }

    // 生成订单号
    const orderNumber = this.generateOrderNumber();

    // 创建订单
    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId,
        status: OrderStatus.PENDING,
        currency: 'USDT',
        subtotal: cart.subtotal,
        taxAmount: cart.taxAmount,
        shippingAmount: cart.shippingAmount,
        discountAmount: cart.discountAmount,
        totalAmount: cart.totalAmount,
        shippingAddress: shippingAddress as any,
        notes,
        orderItems: {
          create: await CartService.convertCartToOrderItems(userId),
        },
      },
      include: {
        orderItems: true,
        user: true,
      },
    });

    // 清空购物车
    await CartService.clearCart(userId);

    // 重新查询完整的订单信息
    const fullOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        orderItems: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
      },
    });

    return fullOrder as Order;
  }

  // 根据ID获取订单
  static async getOrderById(id: string): Promise<Order | null> {
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        orderItems: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        payments: true,
      },
    });

    return order;
  }

  // 根据订单号获取订单
  static async getOrderByNumber(orderNumber: string): Promise<Order | null> {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        orderItems: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        payments: true,
      },
    });

    return order;
  }

  // 获取用户订单
  static async getUserOrders(
    userId: string,
    page = 1,
    limit = 20,
    status?: OrderStatus
  ): Promise<PaginatedResponse<Order>> {
    const where: any = { userId };
    if (status) {
      where.status = status;
    }

    const total = await prisma.order.count({ where });

    const orders = await prisma.order.findMany({
      where,
      include: {
        orderItems: true,
        payments: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: orders,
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

  // 获取所有订单（管理员）
  static async getAllOrders(
    page = 1,
    limit = 20,
    status?: OrderStatus,
    userId?: string
  ): Promise<PaginatedResponse<Order>> {
    const where: any = {};
    if (status) {
      where.status = status;
    }
    if (userId) {
      where.userId = userId;
    }

    const total = await prisma.order.count({ where });

    const orders = await prisma.order.findMany({
      where,
      include: {
        orderItems: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
          },
        },
        payments: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: orders,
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

  // 更新订单状态
  static async updateOrderStatus(
    orderId: string,
    status: OrderStatus,
    notes?: string
  ): Promise<Order> {
    const updateData: any = { status };
    if (notes) {
      updateData.notes = notes;
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: {
        orderItems: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
          },
        },
        payments: true,
      },
    });

    return order;
  }

  // 取消订单
  static async cancelOrder(orderId: string, userId?: string, reason?: string): Promise<Order> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new Error('Order not found');
    }

    // 检查订单状态
    if (order.status !== OrderStatus.PENDING && order.status !== OrderStatus.PAID) {
      throw new Error('Order cannot be cancelled in current status');
    }

    // 如果是用户取消，验证用户权限
    if (userId && order.userId !== userId) {
      throw new Error('Unauthorized to cancel this order');
    }

    // 如果订单已支付，需要退款逻辑
    if (order.status === OrderStatus.PAID) {
      // TODO: 实现退款逻辑
      throw new Error('Refund not implemented yet');
    }

    // 恢复商品库存
    await this.restoreStock(orderId);

    return await this.updateOrderStatus(orderId, OrderStatus.CANCELLED, reason);
  }

  // 恢复库存
  private static async restoreStock(orderId: string): Promise<void> {
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId },
    });

    for (const item of orderItems) {
      // 恢复商品库存
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            increment: item.quantity,
          },
        },
      });

      // 记录库存变动
      await prisma.stockLog.create({
        data: {
          productId: item.productId,
          quantity: item.quantity,
          type: 'RETURN',
          reason: 'Order cancelled',
          orderId,
        },
      });
    }
  }

  // 获取订单统计
  static async getOrderStats(): Promise<{
    total: number;
    pending: number;
    paid: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    refunded: number;
    totalRevenue: number;
    todayOrders: number;
    todayRevenue: number;
  }> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      total,
      pending,
      paid,
      processing,
      shipped,
      delivered,
      cancelled,
      refunded,
      totalRevenueResult,
      todayOrdersResult,
      todayRevenueResult,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      prisma.order.count({ where: { status: OrderStatus.PAID } }),
      prisma.order.count({ where: { status: OrderStatus.PROCESSING } }),
      prisma.order.count({ where: { status: OrderStatus.SHIPPED } }),
      prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      prisma.order.count({ where: { status: OrderStatus.REFUNDED } }),
      prisma.order.aggregate({
        where: { status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] } },
        _sum: { totalAmount: true },
      }),
      prisma.order.count({
        where: {
          createdAt: { gte: today },
        },
      }),
      prisma.order.aggregate({
        where: {
          createdAt: { gte: today },
          status: { in: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED] },
        },
        _sum: { totalAmount: true },
      }),
    ]);

    return {
      total,
      pending,
      paid,
      processing,
      shipped,
      delivered,
      cancelled,
      refunded,
      totalRevenue: Number(totalRevenueResult._sum.totalAmount || 0),
      todayOrders: todayOrdersResult,
      todayRevenue: Number(todayRevenueResult._sum.totalAmount || 0),
    };
  }

  // 搜索订单
  static async searchOrders(query: string, page = 1, limit = 20): Promise<PaginatedResponse<Order>> {
    const total = await prisma.order.count({
      where: {
        OR: [
          { orderNumber: { contains: query, mode: 'insensitive' } },
          { user: { email: { contains: query, mode: 'insensitive' } } },
          { user: { username: { contains: query, mode: 'insensitive' } } },
        ],
      },
    });

    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { orderNumber: { contains: query, mode: 'insensitive' } },
          { user: { email: { contains: query, mode: 'insensitive' } } },
          { user: { username: { contains: query, mode: 'insensitive' } } },
        ],
      },
      include: {
        orderItems: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
          },
        },
        payments: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: orders,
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
}