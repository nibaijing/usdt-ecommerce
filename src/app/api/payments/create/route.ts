import { NextRequest, NextResponse } from 'next/server';
import { USDTPaymentService } from '@/lib/usdt-payment';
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
    const { orderId, amount, paymentMethod } = body;

    if (!orderId || !amount || !paymentMethod) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Order ID, amount, and payment method are required' },
        { status: 400 }
      );
    }

    const payment = await USDTPaymentService.createPayment(
      orderId,
      userId,
      Number(amount),
      paymentMethod
    );

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { payment },
    });
  } catch (error) {
    console.error('Create payment error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create payment' 
      },
      { status: 500 }
    );
  }
}