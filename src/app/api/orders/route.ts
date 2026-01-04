import { NextRequest, NextResponse } from 'next/server';
import { OrderService } from '@/lib/order';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { shippingAddress, paymentMethod, notes } = body;

    if (!shippingAddress || !paymentMethod) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Shipping address and payment method are required' },
        { status: 400 }
      );
    }

    // 验证收货地址
    const requiredAddressFields = ['street', 'city', 'state', 'zipCode', 'country'];
    for (const field of requiredAddressFields) {
      if (!shippingAddress[field]) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: `${field} is required in shipping address` },
          { status: 400 }
        );
      }
    }

    if (!['USDT_ERC20', 'USDT_TRC20'].includes(paymentMethod)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid payment method' },
        { status: 400 }
      );
    }

    const order = await OrderService.createOrder(
      userId,
      shippingAddress,
      paymentMethod,
      notes
    );

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { order },
    });
  } catch (error) {
    console.error('Create order error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create order' 
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page')) || 1;
    const limit = Number(searchParams.get('limit')) || 20;
    const status = searchParams.get('status') as any;
    const filterUserId = searchParams.get('userId');

    let result;

    if (userRole === 'ADMIN') {
      // 管理员可以查看所有订单
      result = await OrderService.getAllOrders(page, limit, status, filterUserId);
    } else {
      // 普通用户只能查看自己的订单
      result = await OrderService.getUserOrders(userId, page, limit, status);
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Get orders error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get orders' 
      },
      { status: 500 }
    );
  }
}