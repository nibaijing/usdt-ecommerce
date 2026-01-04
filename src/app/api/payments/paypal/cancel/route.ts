import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { PaymentStatus } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (token) {
      // Update payment status to cancelled
      await prisma.payment.updateMany({
        where: { transactionHash: token },
        data: { status: PaymentStatus.CANCELLED },
      });
    }

    // Redirect to checkout with cancellation message
    return NextResponse.redirect(
      new URL('/checkout?status=cancelled', request.url)
    );
  } catch (error) {
    console.error('PayPal cancel error:', error);
    return NextResponse.redirect(
      new URL('/checkout?error=cancel_failed', request.url)
    );
  }
}
