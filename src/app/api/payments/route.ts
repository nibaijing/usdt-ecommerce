import { NextRequest, NextResponse } from 'next/server';
import { USDTPaymentService } from '@/lib/usdt-payment';
import { ApiResponse, PaymentMethod } from '@/types';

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

    if (!Object.values(PaymentMethod).includes(paymentMethod)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid payment method' },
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

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const paymentId = searchParams.get('paymentId');

    if (!paymentId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Payment ID is required' },
        { status: 400 }
      );
    }

    const payment = await USDTPaymentService.getPaymentInfo(paymentId);

    if (!payment) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Payment not found' },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { payment },
    });
  } catch (error) {
    console.error('Get payment error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get payment' 
      },
      { status: 500 }
    );
  }
}