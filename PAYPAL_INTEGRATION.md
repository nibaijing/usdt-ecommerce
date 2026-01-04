# PayPal Integration Guide

This guide explains how to configure and use the PayPal payment integration in the USDT E-commerce Platform.

## Features

- PayPal checkout integration
- Support for PayPal Orders API (create and capture)
- Webhook support for payment notifications
- Automatic order status updates
- Stock management integration

## Configuration

### 1. Get PayPal Credentials

#### For Sandbox (Testing):
1. Go to https://developer.paypal.com/
2. Log in with your PayPal account
3. Navigate to "Apps & Credentials"
4. Create a new app or use existing sandbox app
5. Copy the Client ID and Client Secret

#### For Production:
1. In PayPal Developer Dashboard
2. Switch to "Live" mode
3. Create a new app
4. Copy the Client ID and Client Secret

### 2. Set Up Webhook (Optional but Recommended)

1. In PayPal Developer Dashboard
2. Create a new webhook
3. Set webhook URL: `https://yourdomain.com/api/payments/paypal/webhook`
4. Select events to listen to:
   - `PAYMENT.CAPTURE.COMPLETED`
   - `PAYMENT.CAPTURE.DENIED`
   - `PAYMENT.CAPTURE.REFUNDED`
5. Copy the Webhook ID

### 3. Environment Variables

Add the following to your `.env` file:

```bash
# PayPal Configuration
PAYPAL_MODE=sandbox  # or 'live' for production
PAYPAL_CLIENT_ID=your-paypal-client-id
PAYPAL_CLIENT_SECRET=your-paypal-client-secret
PAYPAL_WEBHOOK_ID=your-paypal-webhook-id
PAYPAL_RECEIVER_EMAIL=nibaijing@gmail.com
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install @paypal/checkout-server-sdk
```

### 2. Database Migration

Apply the database schema changes:

```bash
npm run db:push
```

This adds:
- `PAYPAL` to `PaymentMethod` enum
- `PAYPAL` to `Network` enum

## How It Works

### Payment Flow

1. **Order Creation**: User creates an order and selects PayPal as payment method
2. **PayPal Order**: System creates a PayPal order via API
3. **User Approval**: User is redirected to PayPal for payment approval
4. **Payment Capture**: On return, system captures the payment
5. **Order Completion**: Order status updates to PAID, stock is adjusted
6. **Webhook Notification** (Optional): PayPal sends webhook confirmation

### Payment Status Updates

- `PENDING`: Payment created, awaiting user action
- `COMPLETED`: Payment successfully captured
- `FAILED`: Payment capture failed or denied
- `CANCELLED`: User cancelled payment

## API Endpoints

### Create Payment
```
POST /api/payments
{
  "orderId": "string",
  "amount": number,
  "paymentMethod": "PAYPAL"
}
```

Response:
```json
{
  "success": true,
  "data": {
    "payment": { ... },
    "paypalOrder": {
      "orderID": "string",
      "approvalUrl": "string"
    }
  }
}
```

### PayPal Return (After User Approval)
```
GET /api/payments/paypal/return?token=xxx&PayerID=xxx
```

Redirects to checkout page with success status.

### PayPal Cancel
```
GET /api/payments/paypal/cancel?token=xxx
```

Redirects to checkout page with cancelled status.

### PayPal Webhook
```
POST /api/payments/paypal/webhook
```

Handles PayPal webhook notifications with signature verification.

### Get PayPal Config
```
GET /api/payments/paypal
```

Returns PayPal client ID for frontend SDK.

## Frontend Integration

The checkout page (`/checkout`) has been updated to include PayPal as a payment option. The PayPal SDK is loaded dynamically using the client ID from the backend.

### PayPal Flow in Frontend

1. User selects "PayPal" payment option
2. Clicks "Place Order"
3. System creates order and PayPal payment
4. User is redirected to PayPal for approval
5. After approval, user is redirected back to the site
6. Payment is captured automatically
7. Order is marked as PAID

## Testing

### Sandbox Testing

1. Use sandbox credentials in `.env`
2. Use PayPal sandbox test accounts
3. Make test purchases
4. Verify orders and payments in dashboard

### Common Test Scenarios

- **Successful Payment**: Complete a full payment flow
- **Cancelled Payment**: Cancel at PayPal page
- **Failed Payment**: Use insufficient funds or invalid cards
- **Webhook Events**: Manually trigger webhooks in PayPal Developer Dashboard

## Security Considerations

1. **Never commit credentials**: Keep `.env` file out of version control
2. **Use HTTPS in production**: PayPal requires HTTPS for webhooks
3. **Webhook verification**: All webhooks are verified using PayPal's signature
4. **CORS configuration**: Ensure CORS is properly configured
5. **Rate limiting**: Implement rate limiting on payment endpoints

## Troubleshooting

### Common Issues

#### "Invalid PayPal client ID"
- Verify `PAYPAL_CLIENT_ID` is set correctly
- Check if using sandbox vs live credentials

#### "Webhook verification failed"
- Ensure `PAYPAL_WEBHOOK_ID` matches the webhook in PayPal Developer Dashboard
- Check if webhook URL is publicly accessible (ngrok for local testing)

#### "Payment capture failed"
- Verify PayPal account balance (for sandbox)
- Check if payment was already captured
- Review PayPal transaction history

#### "Database error on migration"
- Ensure `DATABASE_URL` is properly configured
- Check database connection

### Debug Mode

Enable additional logging:

```javascript
// In paypal-payment.ts
console.log('PayPal order creation:', orderData);
console.log('PayPal capture result:', captureData);
```

## Production Checklist

- [ ] Switch to `PAYPAL_MODE=live`
- [ ] Use production Client ID and Secret
- [ ] Configure production webhook URL
- [ ] Enable HTTPS
- [ ] Set up proper CORS
- [ ] Test full payment flow
- [ ] Monitor webhook delivery
- [ ] Set up email notifications for orders
- [ ] Configure refund process
- [ ] Update receiver email (`PAYPAL_RECEIVER_EMAIL`)

## Support

For issues or questions:
1. Check PayPal Developer Documentation: https://developer.paypal.com/docs/
2. Review error logs
3. Test with sandbox environment first
4. Contact PayPal support for API-specific issues

## Notes

- PayPal payments are processed in USD
- The receiver email is set to `nibaijing@gmail.com` by default
- Webhooks are optional but recommended for real-time payment updates
- Stock is automatically updated when payment is completed
- Order status changes to `PAID` only after successful payment capture
