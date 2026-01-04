import { NextRequest, NextResponse } from 'next/server';
import { PayPalPaymentService } from '@/lib/paypal-payment';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const config = PayPalPaymentService.getPayPalConfig();

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { config },
    });
  } catch (error) {
    console.error('Get PayPal config error:', error);
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get PayPal configuration' 
      },
      { status: 500 }
    );
  }
}
