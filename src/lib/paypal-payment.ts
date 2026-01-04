import { prisma } from './prisma';
import { Payment, PaymentMethod, PaymentStatus, Network } from '@/types';

export class PayPalPaymentService {
  private static readonly PAYPAL_CLIENT_ID = process.env.PAYPAL_CLIENT_ID || '';
  private static readonly PAYPAL_CLIENT_SECRET = process.env.PAYPAL_CLIENT_SECRET || '';
  private static readonly PAYPAL_MODE = process.env.PAYPAL_MODE || 'sandbox'; // 'sandbox' or 'live'
  private static readonly PAYPAL_WEBHOOK_ID = process.env.PAYPAL_WEBHOOK_ID || '';
  private static readonly PAYPAL_RECEIVER_EMAIL = process.env.PAYPAL_RECEIVER_EMAIL || 'nibaijing@gmail.com';

  // Get PayPal API base URL based on mode
  private static getBaseUrl(): string {
    return this.PAYPAL_MODE === 'live'
      ? 'https://api-m.paypal.com'
      : 'https://api-m.sandbox.paypal.com';
  }

  // Get access token for PayPal API
  private static async getAccessToken(): Promise<string> {
    const auth = Buffer.from(
      `${this.PAYPAL_CLIENT_ID}:${this.PAYPAL_CLIENT_SECRET}`
    ).toString('base64');

    const response = await fetch(`${this.getBaseUrl()}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${auth}`,
      },
      body: 'grant_type=client_credentials',
    });

    if (!response.ok) {
      throw new Error('Failed to get PayPal access token');
    }

    const data = await response.json();
    return data.access_token;
  }

  // Create PayPal order
  static async createPayPalOrder(
    orderId: string,
    amount: number,
    currency: string = 'USD'
  ): Promise<{
    orderID: string;
    approvalUrl: string;
  }> {
    const accessToken = await this.getAccessToken();

    const response = await fetch(`${this.getBaseUrl()}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: orderId,
            amount: {
              currency_code: currency,
              value: amount.toFixed(2),
            },
            payee: {
              email_address: this.PAYPAL_RECEIVER_EMAIL,
            },
          },
        ],
        application_context: {
          brand_name: 'USDT E-commerce',
          landing_page: 'BILLING',
          user_action: 'PAY_NOW',
          return_url: `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/payments/paypal/return`,
          cancel_url: `${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/payments/paypal/cancel`,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('PayPal order creation failed:', error);
      throw new Error('Failed to create PayPal order');
    }

    const orderData = await response.json();

    // Find approval link
    const approvalLink = orderData.links?.find(
      (link: any) => link.rel === 'approve'
    );

    if (!approvalLink) {
      throw new Error('No approval link found in PayPal response');
    }

    // Save PayPal order ID to payment record
    await prisma.payment.updateMany({
      where: { orderId },
      data: {
        transactionHash: orderData.id, // Store PayPal order ID in transactionHash field
      },
    });

    return {
      orderID: orderData.id,
      approvalUrl: approvalLink.href,
    };
  }

  // Capture PayPal payment after user approval
  static async capturePayment(payPalOrderId: string): Promise<Payment> {
    const accessToken = await this.getAccessToken();

    const response = await fetch(
      `${this.getBaseUrl()}/v2/checkout/orders/${payPalOrderId}/capture`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('PayPal capture failed:', error);
      throw new Error('Failed to capture PayPal payment');
    }

    const captureData = await response.json();

    // Find payment record by PayPal order ID
    const payment = await prisma.payment.findFirst({
      where: { transactionHash: payPalOrderId },
      include: { order: true, user: true },
    });

    if (!payment) {
      throw new Error('Payment record not found');
    }

    // Update payment status
    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.COMPLETED,
        confirmedAt: new Date(),
        fromAddress: captureData.payer?.email_address || 'unknown',
      },
      include: { order: true, user: true },
    });

    // Update order status
    await prisma.order.update({
      where: { id: payment.orderId },
      data: { status: 'PAID' },
    });

    // Update product stock
    await this.updateProductStock(payment.orderId);

    return updatedPayment;
  }

  // Verify PayPal webhook signature
  static async verifyWebhookSignature(
    headers: Headers,
    body: string
  ): Promise<boolean> {
    const transmissionId = headers.get('paypal-transmission-id');
    const timestamp = headers.get('paypal-transmission-time');
    const certId = headers.get('paypal-cert-id');
    const signature = headers.get('paypal-transmission-sig');
    const webhookId = this.PAYPAL_WEBHOOK_ID;

    if (!transmissionId || !timestamp || !certId || !signature || !webhookId) {
      return false;
    }

    try {
      const accessToken = await this.getAccessToken();
      const authUrl = `${this.getBaseUrl()}/v1/notifications/verify-webhook-signature`;

      const response = await fetch(authUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          auth_algo: headers.get('paypal-auth-algo'),
          cert_id: certId,
          transmission_id: transmissionId,
          transmission_sig: signature,
          transmission_time: timestamp,
          webhook_id: webhookId,
          webhook_event: JSON.parse(body),
        }),
      });

      if (!response.ok) {
        console.error('Webhook verification failed');
        return false;
      }

      const verificationResult = await response.json();
      return verificationResult.verification_status === 'SUCCESS';
    } catch (error) {
      console.error('Webhook verification error:', error);
      return false;
    }
  }

  // Handle PayPal webhook notifications
  static async handleWebhook(eventData: any): Promise<void> {
    const eventType = eventData.event_type;
    const resource = eventData.resource;

    console.log(`PayPal webhook received: ${eventType}`);

    switch (eventType) {
      case 'PAYMENT.CAPTURE.COMPLETED':
        await this.handlePaymentCompleted(resource);
        break;
      case 'PAYMENT.CAPTURE.DENIED':
        await this.handlePaymentDenied(resource);
        break;
      case 'PAYMENT.CAPTURE.REFUNDED':
        await this.handlePaymentRefunded(resource);
        break;
      default:
        console.log(`Unhandled PayPal webhook event: ${eventType}`);
    }
  }

  // Handle successful payment capture
  private static async handlePaymentCompleted(resource: any): Promise<void> {
    const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;
    if (!paypalOrderId) {
      console.error('No PayPal order ID in webhook');
      return;
    }

    const payment = await prisma.payment.findFirst({
      where: { transactionHash: paypalOrderId },
    });

    if (!payment) {
      console.error('Payment not found for PayPal order:', paypalOrderId);
      return;
    }

    // Update payment status if not already completed
    if (payment.status !== PaymentStatus.COMPLETED) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.COMPLETED,
          confirmedAt: new Date(),
          fromAddress: resource.payer?.email_address || 'unknown',
        },
      });

      // Update order status
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'PAID' },
      });

      // Update product stock
      await this.updateProductStock(payment.orderId);

      console.log(`Payment ${payment.id} completed via webhook`);
    }
  }

  // Handle denied payment
  private static async handlePaymentDenied(resource: any): Promise<void> {
    const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;
    if (!paypalOrderId) return;

    const payment = await prisma.payment.findFirst({
      where: { transactionHash: paypalOrderId },
    });

    if (payment) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED },
      });
      console.log(`Payment ${payment.id} denied via webhook`);
    }
  }

  // Handle refunded payment
  private static async handlePaymentRefunded(resource: any): Promise<void> {
    const paypalOrderId = resource.supplementary_data?.related_ids?.order_id;
    if (!paypalOrderId) return;

    const payment = await prisma.payment.findFirst({
      where: { transactionHash: paypalOrderId },
      include: { order: true },
    });

    if (payment) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.CANCELLED },
      });

      // Optionally update order status to REFUNDED
      await prisma.order.update({
        where: { id: payment.orderId },
        data: { status: 'REFUNDED' },
      });

      console.log(`Payment ${payment.id} refunded via webhook`);
    }
  }

  // Update product stock after successful payment
  private static async updateProductStock(orderId: string): Promise<void> {
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId },
    });

    for (const item of orderItems) {
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      // Log stock change
      await prisma.stockLog.create({
        data: {
          productId: item.productId,
          quantity: -item.quantity,
          type: 'OUTBOUND',
          reason: 'Order fulfillment',
          orderId,
        },
      });
    }
  }

  // Get PayPal payment info for display
  static async getPayPalPaymentInfo(paymentId: string): Promise<{
    orderID: string;
    status: string;
    amount: number;
    currency: string;
  } | null> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment || payment.paymentMethod !== PaymentMethod.PAYPAL) {
      return null;
    }

    const accessToken = await this.getAccessToken();

    const response = await fetch(
      `${this.getBaseUrl()}/v2/checkout/orders/${payment.transactionHash}`,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      }
    );

    if (!response.ok) {
      return null;
    }

    const orderData = await response.json();

    return {
      orderID: orderData.id,
      status: orderData.status,
      amount: Number(orderData.purchase_units[0]?.amount?.value || 0),
      currency: orderData.purchase_units[0]?.amount?.currency_code || 'USD',
    };
  }

  // Get PayPal configuration for frontend
  static getPayPalConfig() {
    return {
      clientId: this.PAYPAL_CLIENT_ID,
      currency: 'USD',
      receiverEmail: this.PAYPAL_RECEIVER_EMAIL,
    };
  }
}
