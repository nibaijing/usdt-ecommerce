import Image from 'next/image';
import Link from 'next/link';
import { Cart, CartItem } from '@/types';
import { useCart } from '@/hooks/useCart';
import { Minus, Plus, X, ShoppingBag } from 'lucide-react';

export function CartSummary() {
  const { cart, removeFromCart, updateCartItem, isLoading } = useCart();

  if (!cart || cart.items.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-md p-8 text-center">
        <ShoppingBag className="h-16 w-16 text-gray-400 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">
          Your cart is empty
        </h3>
        <p className="text-gray-600 mb-4">
          Looks like you haven't added any items to your cart yet.
        </p>
        <Link
          href="/products"
          className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const handleQuantityChange = async (itemId: string, productId: string, currentQuantity: number, delta: number) => {
    const newQuantity = currentQuantity + delta;
    if (newQuantity > 0) {
      await updateCartItem(productId, newQuantity);
    } else {
      await removeFromCart(productId);
    }
  };

  const handleRemoveItem = async (productId: string) => {
    await removeFromCart(productId);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Cart Items */}
      <div className="lg:col-span-2">
        <div className="bg-white rounded-lg shadow-md">
          <div className="px-6 py-4 border-b">
            <h2 className="text-lg font-medium text-gray-900">
              Shopping Cart ({cart.items.length} items)
            </h2>
          </div>

          <div className="divide-y">
            {cart.items.map((item) => (
              <div key={item.id} className="p-6">
                <div className="flex items-start space-x-4">
                  {/* Product Image */}
                  <div className="flex-shrink-0 w-20 h-20">
                    {item.product.image ? (
                      <Image
                        src={item.product.image}
                        alt={item.product.name}
                        width={80}
                        height={80}
                        className="object-cover rounded-md"
                      />
                    ) : (
                      <div className="w-full h-full bg-gray-200 rounded-md flex items-center justify-center">
                        <span className="text-gray-400 text-xs">No Image</span>
                      </div>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between">
                      <div>
                        <Link
                          href={`/product/${item.product.slug}`}
                          className="text-sm font-medium text-gray-900 hover:text-primary-600"
                        >
                          {item.product.name}
                        </Link>
                        <p className="mt-1 text-sm text-gray-500">
                          {item.product.category.name}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveItem(item.productId)}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between mt-4">
                      <div className="flex items-center space-x-2">
                        {/* Quantity Selector */}
                        <div className="flex items-center border rounded-md">
                          <button
                            onClick={() => handleQuantityChange(item.id, item.productId, item.quantity, -1)}
                            disabled={isLoading}
                            className="p-1 hover:bg-gray-100 disabled:opacity-50"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-3 py-1 text-sm font-medium">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => handleQuantityChange(item.id, item.productId, item.quantity, 1)}
                            disabled={isLoading}
                            className="p-1 hover:bg-gray-100 disabled:opacity-50"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <div className="text-sm font-medium text-gray-900">
                          ${Number(item.product.price).toFixed(2)} USDT
                        </div>
                        <div className="text-sm text-gray-500">
                          ${Number(item.product.price * item.quantity).toFixed(2)} USDT total
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Continue Shopping */}
          <div className="p-6 border-t">
            <Link
              href="/products"
              className="inline-flex items-center text-sm font-medium text-primary-600 hover:text-primary-700"
            >
              ← Continue Shopping
            </Link>
          </div>
        </div>
      </div>

      {/* Order Summary */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            Order Summary
          </h2>

          <div className="space-y-3">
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

            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Discount</span>
                <span className="font-medium text-green-600">
                  -${cart.discountAmount.toFixed(2)} USDT
                </span>
              </div>
            )}

            <div className="pt-3 border-t">
              <div className="flex justify-between">
                <span className="text-base font-medium text-gray-900">
                  Total
                </span>
                <span className="text-base font-bold text-gray-900">
                  ${cart.totalAmount.toFixed(2)} USDT
                </span>
              </div>
            </div>

            {cart.shippingAmount > 0 && (
              <p className="text-xs text-gray-500">
                Add ${(100 - cart.subtotal).toFixed(2)} more for free shipping
              </p>
            )}
          </div>

          {/* Checkout Button */}
          <div className="mt-6">
            <Link
              href="/checkout"
              className="w-full flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
            >
              Proceed to Checkout
            </Link>
          </div>

          {/* Security Note */}
          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500">
              🔒 Secure checkout with USDT payment
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}