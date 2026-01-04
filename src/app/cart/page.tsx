import { Metadata } from 'next';
import { Layout } from '@/components/Layout';
import { CartSummary } from '@/components/CartSummary';

export const metadata: Metadata = {
  title: 'Shopping Cart - USDT Store',
  description: 'Review and manage your shopping cart items',
};

export default function CartPage() {
  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Shopping Cart</h1>
          <p className="text-gray-600 mt-2">
            Review your items and proceed to checkout
          </p>
        </div>

        <CartSummary />
      </div>
    </Layout>
  );
}