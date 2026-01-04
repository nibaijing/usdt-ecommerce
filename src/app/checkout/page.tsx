'use client';

import { useState, useEffect } from 'react';
import { Layout } from '@/components/Layout';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { Address } from '@/types';
import { USDTPaymentService } from '@/lib/usdt-payment';
import { OrderService } from '@/lib/order';
import { CreditCard, Truck, Shield, CheckCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function CheckoutPage() {
  const { cart } = useCart();
  const { user } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [selectedPayment, setSelectedPayment] = useState<'USDT_ERC20' | 'USDT_TRC20' | 'PAYPAL'>('USDT_ERC20');
  const [paypalConfig, setPaypalConfig] = useState<any>(null);
  const [paypalScriptLoaded, setPaypalScriptLoaded] = useState(false);

  // Load PayPal config
  useEffect(() => {
    const fetchPaypalConfig = async () => {
      try {
        const response = await fetch('/api/payments/paypal');
        const data = await response.json();
        if (data.success && data.data.config) {
          setPaypalConfig(data.data.config);

          // Load PayPal SDK
          if (data.data.config.clientId) {
            const script = document.createElement('script');
            script.src = `https://www.paypal.com/sdk/js?client-id=${data.data.config.clientId}&currency=USD`;
            script.onload = () => setPaypalScriptLoaded(true);
            document.body.appendChild(script);
          }
        }
      } catch (error) {
        console.error('Failed to load PayPal config:', error);
      }
    };

    fetchPaypalConfig();
  }, []);

  // Initialize PayPal buttons when config is loaded
  useEffect(() => {
    if (paypalScriptLoaded && paypalConfig && typeof window !== 'undefined' && (window as any).paypal) {
      // PayPal buttons will be rendered in the JSX
    }
  }, [paypalScriptLoaded, paypalConfig]);
  const [shippingAddress, setShippingAddress] = useState<Partial<Address>>({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    isDefault: false,
  });
  const [order, setOrder] = useState(null);
  const [payment, setPayment] = useState(null);

  // Redirect if cart is empty
  useEffect(() => {
    if (!cart || cart.items.length === 0) {
      router.push('/cart');
    }
  }, [cart, router]);

  // Redirect if not logged in
  useEffect(() => {
    if (!user) {
      router.push('/login?redirect=/checkout');
    }
  }, [user, router]);

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStep(2);
  };

  const handlePaymentSelection = (paymentMethod: 'USDT_ERC20' | 'USDT_TRC20' | 'PAYPAL') => {
    setSelectedPayment(paymentMethod);
  };

  const createOrder = async () => {
    setLoading(true);
    try {
      // Create order
      const newOrder = await OrderService.createOrder(
        user!.id,
        shippingAddress as Address,
        selectedPayment
      );
      setOrder(newOrder);

      if (selectedPayment === 'PAYPAL') {
        // Create payment and get PayPal order
        const response = await fetch('/api/payments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': user!.id,
          },
          body: JSON.stringify({
            orderId: newOrder.id,
            amount: cart!.totalAmount,
            paymentMethod: 'PAYPAL',
          }),
        });

        const data = await response.json();
        if (data.success && data.data.paypalOrder) {
          setPayment(data.data.payment);
          // Redirect to PayPal for payment
          window.location.href = data.data.paypalOrder.approvalUrl;
        } else {
          throw new Error('Failed to create PayPal order');
        }
      } else {
        // Create USDT payment
        const newPayment = await USDTPaymentService.createPayment(
          newOrder.id,
          user!.id,
          cart!.totalAmount,
          selectedPayment
        );
        setPayment(newPayment);
        setStep(3);
      }
    } catch (error) {
      console.error('Failed to create order:', error);
      alert('Failed to create order. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (!cart || cart.items.length === 0 || !user) {
    return null;
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>
          <p className="text-gray-600 mt-2">
            Complete your order with USDT payment
          </p>
        </div>

        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-center space-x-4">
            {[
              { step: 1, label: 'Shipping' },
              { step: 2, label: 'Payment' },
              { step: 3, label: 'Complete' },
            ].map((item) => (
              <div key={item.step} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-8 h-8 rounded-full ${
                    step >= item.step
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-200 text-gray-600'
                  }`}
                >
                  {step > item.step ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <span className="text-sm font-medium">{item.step}</span>
                  )}
                </div>
                <span className="ml-2 text-sm font-medium text-gray-900">
                  {item.label}
                </span>
                {item.step < 3 && (
                  <div className="w-8 h-0.5 bg-gray-300 mx-4" />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Step 1: Shipping Address */}
            {step === 1 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Shipping Address
                </h2>

                <form onSubmit={handleAddressSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        First Name
                      </label>
                      <input
                        type="text"
                        required
                        value={user.firstName || ''}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Last Name
                      </label>
                      <input
                        type="text"
                        required
                        value={user.lastName || ''}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={user.email}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Phone
                    </label>
                    <input
                      type="tel"
                      value={user.phone || ''}
                      readOnly
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Street Address
                    </label>
                    <input
                      type="text"
                      required
                      value={shippingAddress.street}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, street: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="123 Main St"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={shippingAddress.city}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, city: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        placeholder="New York"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        required
                        value={shippingAddress.state}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, state: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        placeholder="NY"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        ZIP Code
                      </label>
                      <input
                        type="text"
                        required
                        value={shippingAddress.zipCode}
                        onChange={(e) =>
                          setShippingAddress({ ...shippingAddress, zipCode: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                        placeholder="10001"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Country
                    </label>
                    <select
                      required
                      value={shippingAddress.country}
                      onChange={(e) =>
                        setShippingAddress({ ...shippingAddress, country: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">Select Country</option>
                      <option value="US">United States</option>
                      <option value="CN">China</option>
                      <option value="GB">United Kingdom</option>
                      <option value="CA">Canada</option>
                      <option value="AU">Australia</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-primary-600 text-white px-6 py-3 rounded-md font-medium hover:bg-primary-700"
                  >
                    Continue to Payment
                  </button>
                </form>
              </div>
            )}

            {/* Step 2: Payment Method */}
            {step === 2 && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-6">
                  Select Payment Method
                </h2>

                <div className="space-y-4">
                  <div
                    onClick={() => handlePaymentSelection('USDT_ERC20')}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      selectedPayment === 'USDT_ERC20'
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">USDT (ERC20)</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          Pay with USDT on Ethereum network
                        </p>
                      </div>
                      <div className="ml-4">
                        <img
                          src="/images/ethereum-logo.png"
                          alt="Ethereum"
                          className="h-8 w-8"
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => handlePaymentSelection('USDT_TRC20')}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      selectedPayment === 'USDT_TRC20'
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">USDT (TRC20)</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          Pay with USDT on Tron network (lower fees)
                        </p>
                      </div>
                      <div className="ml-4">
                        <img
                          src="/images/tron-logo.png"
                          alt="Tron"
                          className="h-8 w-8"
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    onClick={() => handlePaymentSelection('PAYPAL')}
                    className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                      selectedPayment === 'PAYPAL'
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center">
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900">PayPal</h3>
                        <p className="text-sm text-gray-600 mt-1">
                          Pay securely with PayPal
                        </p>
                      </div>
                      <div className="ml-4">
                        <svg className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106zm14.146-14.42a3.35 3.35 0 0 0-.607-.541c-.016.086-.031.173-.048.26-1.02 5.249-4.416 7.052-9.2 7.052h-2.19c-.4 0-.74.276-.838.663l-1.354 8.592h-.567a.643.643 0 0 0-.633.739l1.079 6.841a.641.641 0 0 0 .633.74h2.838a.641.641 0 0 0 .633-.536l.226-1.425c.066-.418.464-.717.883-.717h.548c3.556 0 6.335-1.444 7.142-5.618.336-1.732.162-3.178-.739-4.19-.28-.315-.62-.574-1.004-.8"/>
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex space-x-4">
                  <button
                    onClick={() => setStep(1)}
                    className="flex-1 border border-gray-300 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-50"
                  >
                    Back
                  </button>
                  <button
                    onClick={createOrder}
                    disabled={loading}
                    className="flex-1 bg-primary-600 text-white px-6 py-3 rounded-md font-medium hover:bg-primary-700 disabled:opacity-50"
                  >
                    {loading ? 'Processing...' : 'Place Order'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Payment Instructions */}
            {step === 3 && payment && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <div className="text-center mb-6">
                  <CheckCircle className="h-16 w-16 text-green-600 mx-auto mb-4" />
                  <h2 className="text-xl font-semibold text-gray-900 mb-2">
                    Order Created Successfully!
                  </h2>
                  <p className="text-gray-600">
                    Order ID: {order.orderNumber}
                  </p>
                </div>

                <div className="border-t border-b py-6 mb-6">
                  <h3 className="font-medium text-gray-900 mb-4">
                    Payment Instructions
                  </h3>
                  
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <p className="text-sm text-gray-600 mb-2">
                      Please send the exact amount of USDT to the address below:
                    </p>
                    <div className="bg-white border rounded p-3">
                      <div className="text-xs text-gray-500 mb-1">Send to:</div>
                      <div className="font-mono text-sm break-all">
                        {payment.toAddress}
                      </div>
                    </div>
                  </div>

                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h4 className="font-medium text-yellow-800 mb-2">Payment Details:</h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Amount:</span>
                        <span className="font-medium">
                          ${cart.totalAmount.toFixed(2)} USDT
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Network:</span>
                        <span className="font-medium">
                          {selectedPayment === 'USDT_ERC20' ? 'Ethereum (ERC20)' : 'Tron (TRC20)'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Required Confirmations:</span>
                        <span className="font-medium">2</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Transaction Hash (after payment)
                    </label>
                    <input
                      type="text"
                      placeholder="0x... or transaction hash"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button className="border border-gray-300 text-gray-700 px-6 py-3 rounded-md font-medium hover:bg-gray-50">
                    Download Invoice
                  </button>
                  <button className="bg-primary-600 text-white px-6 py-3 rounded-md font-medium hover:bg-primary-700">
                    Submit Payment Proof
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Order Summary
              </h2>

              <div className="space-y-3 mb-4">
                {cart.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      {item.product.name} × {item.quantity}
                    </span>
                    <span className="font-medium">
                      ${(Number(item.product.price) * item.quantity).toFixed(2)} USDT
                    </span>
                  </div>
                ))}
              </div>

              <div className="border-t pt-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">
                    ${cart.subtotal.toFixed(2)} USDT
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Tax (10%)</span>
                  <span className="font-medium">
                    ${cart.taxAmount.toFixed(2)} USDT
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Shipping</span>
                  <span className="font-medium">
                    {cart.shippingAmount === 0 ? 'FREE' : `$${cart.shippingAmount.toFixed(2)} USDT`}
                  </span>
                </div>
                <div className="border-t pt-2 flex justify-between">
                  <span className="text-base font-medium text-gray-900">Total</span>
                  <span className="text-base font-bold text-gray-900">
                    ${cart.totalAmount.toFixed(2)} USDT
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center text-sm text-gray-600">
                  <Truck className="h-4 w-4 mr-2 text-green-600" />
                  Free shipping on orders over $100
                </div>
                <div className="flex items-center text-sm text-gray-600">
                  <Shield className="h-4 w-4 mr-2 text-green-600" />
                  Secure blockchain payment
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}