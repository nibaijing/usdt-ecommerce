import { NextRequest, NextResponse } from 'next/server';
import { OrderService } from '@/lib/order';
import { ApiResponse, OrderStatus } from '@/types';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const order = await OrderService.getOrderById(params.id);

    if (!order) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // 检查权限：普通用户只能查看自己的订单
    if (userRole !== 'ADMIN' && order.userId !== userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { order },
    });
  } catch (error) {
    console.error('Get order error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get order' 
      },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { status, notes } = body;

    if (!status || !Object.values(OrderStatus).includes(status)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid order status' },
        { status: 400 }
      );
    }

    const order = await OrderService.getOrderById(params.id);

    if (!order) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Order not found' },
        { status: 404 }
      );
    }

    // 检查权限
    if (userRole !== 'ADMIN' && order.userId !== userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Access denied' },
        { status: 403 }
      );
    }

    // 普通用户只能取消订单
    if (userRole !== 'ADMIN' && status !== OrderStatus.CANCELLED) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const updatedOrder = await OrderService.updateOrderStatus(
      params.id,
      status,
      notes
    );

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { order: updatedOrder },
    });
  } catch (error) {
    console.error('Update order error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update order' 
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { reason } = body;

    const order = await OrderService.cancelOrder(
      params.id,
      userRole === 'ADMIN' ? undefined : userId,
      reason
    );

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { order },
    });
  } catch (error) {
    console.error('Cancel order error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to cancel order' 
      },
      { status: 500 }
    );
  }
}