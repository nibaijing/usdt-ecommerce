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
    const { paymentId } = body;

    if (!paymentId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Payment ID is required' },
        { status: 400 }
      );
    }

    const payment = await USDTPaymentService.checkPaymentStatus(paymentId);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { payment },
    });
  } catch (error) {
    console.error('Check payment error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to check payment' 
      },
      { status: 500 }
    );
  }
}