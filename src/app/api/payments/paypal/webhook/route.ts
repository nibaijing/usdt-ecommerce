import { NextRequest, NextResponse } from 'next/server';
import { PayPalPaymentService } from '@/lib/paypal-payment';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    // Get raw body for signature verification
    const body = await request.text();
    const headers = request.headers;

    // Verify webhook signature
    const isValid = await PayPalPaymentService.verifyWebhookSignature(
      headers,
      body
    );

    if (!isValid) {
      console.error('Invalid PayPal webhook signature');
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid signature' },
        { status: 401 }
      );
    }

    // Parse webhook event
    const eventData = JSON.parse(body);

    // Handle the webhook event
    await PayPalPaymentService.handleWebhook(eventData);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Webhook processed successfully',
    });
  } catch (error) {
    console.error('PayPal webhook error:', error);
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Webhook processing failed' 
      },
      { status: 500 }
    );
  }
}
