import { NextRequest, NextResponse } from 'next/server';
import { PayPalPaymentService } from '@/lib/paypal-payment';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    const payerId = searchParams.get('PayerID');

    if (!token) {
      return NextResponse.redirect(
        new URL('/checkout?error=missing_token', request.url)
      );
    }

    try {
      // Capture the PayPal payment
      await PayPalPaymentService.capturePayment(token);

      // Redirect to success page
      return NextResponse.redirect(
        new URL('/checkout?status=success', request.url)
      );
    } catch (error) {
      console.error('PayPal capture error:', error);
      return NextResponse.redirect(
        new URL('/checkout?error=capture_failed', request.url)
      );
    }
  } catch (error) {
    console.error('PayPal return error:', error);
    return NextResponse.redirect(
      new URL('/checkout?error=unknown', request.url)
    );
  }
}
