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
    const { paymentId, transactionHash, fromAddress } = body;

    if (!paymentId || !transactionHash || !fromAddress) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Payment ID, transaction hash, and from address are required' },
        { status: 400 }
      );
    }

    const payment = await USDTPaymentService.addTransactionHash(
      paymentId,
      transactionHash,
      fromAddress
    );

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { payment },
    });
  } catch (error) {
    console.error('Add transaction hash error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to add transaction hash' 
      },
      { status: 500 }
    );
  }
}