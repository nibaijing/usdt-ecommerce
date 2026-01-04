import { Metadata } from 'next';
import { Layout } from '@/components/Layout';
import { ProductCard } from '@/components/ProductCard';
import { ProductService } from '@/lib/product';
import { CategoryService } from '@/lib/category';
import Link from 'next/link';
import { ArrowRight, Star, Shield, Truck, HeadphonesIcon } from 'lucide-react';

export const metadata: Metadata = {
  title: 'USDT Store - Secure Crypto Shopping',
  description: 'Shop with USDT - secure blockchain payments for quality products',
};

export default async function HomePage() {
  // Fetch featured products and categories
  const featuredProducts = await ProductService.getFeaturedProducts(8);
  const categories = await CategoryService.getCategories();

  return (
    <Layout>
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-4">
              Shop with USDT
            </h1>
            <p className="text-xl md:text-2xl mb-8 opacity-90">
              Secure, fast, and reliable cryptocurrency shopping
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/products"
                className="inline-flex items-center px-8 py-3 border border-transparent text-lg font-medium rounded-md text-primary-600 bg-white hover:bg-gray-100"
              >
                Shop Now
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
              <Link
                href="#how-it-works"
                className="inline-flex items-center px-8 py-3 border-2 border-white text-lg font-medium rounded-md text-white hover:bg-white hover:text-primary-600 transition-colors"
              >
                How It Works
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="flex justify-center">
                <Shield className="h-12 w-12 text-primary-600" />
              </div>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                Secure Payment
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Blockchain-secured USDT transactions
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center">
                <Truck className="h-12 w-12 text-primary-600" />
              </div>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                Fast Shipping
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Worldwide delivery with tracking
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center">
                <Star className="h-12 w-12 text-primary-600" />
              </div>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                Quality Products
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Curated selection of premium items
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center">
                <HeadphonesIcon className="h-12 w-12 text-primary-600" />
              </div>
              <h3 className="mt-4 text-lg font-medium text-gray-900">
                24/7 Support
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Dedicated customer service team
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              Shop by Category
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Find what you're looking for in our organized categories
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {categories.slice(0, 8).map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="group block bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow"
              >
                <div className="aspect-w-16 aspect-h-9">
                  {category.image ? (
                    <img
                      src={category.image}
                      alt={category.name}
                      className="w-full h-48 object-cover rounded-t-lg group-hover:opacity-90 transition-opacity"
                    />
                  ) : (
                    <div className="w-full h-48 bg-gray-200 rounded-t-lg flex items-center justify-center">
                      <span className="text-gray-400">{category.name}</span>
                    </div>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="text-lg font-medium text-gray-900 group-hover:text-primary-600">
                    {category.name}
                  </h3>
                  {category.description && (
                    <p className="mt-2 text-sm text-gray-600">
                      {category.description}
                    </p>
                  )}
                  <p className="mt-2 text-sm text-primary-600 font-medium">
                    {category.productCount || 0} products
                  </p>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center mt-12">
            <Link
              href="/categories"
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
            >
              View All Categories
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Featured Products Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              Featured Products
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Handpicked items just for you
            </p>
          </div>

          {featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600">No featured products available at the moment.</p>
            </div>
          )}

          <div className="text-center mt-12">
            <Link
              href="/products"
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-primary-600 hover:bg-primary-700"
            >
              Shop All Products
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900">
              How It Works
            </h2>
            <p className="mt-4 text-lg text-gray-600">
              Simple steps to shop with USDT
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="flex justify-center items-center w-16 h-16 bg-primary-600 text-white rounded-full text-2xl font-bold mx-auto mb-4">
                1
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                Browse & Select
              </h3>
              <p className="text-gray-600">
                Explore our wide range of products and add items to your cart
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center items-center w-16 h-16 bg-primary-600 text-white rounded-full text-2xl font-bold mx-auto mb-4">
                2
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                Checkout & Pay
              </h3>
              <p className="text-gray-600">
                Complete checkout and pay with USDT (ERC20 or TRC20)
              </p>
            </div>

            <div className="text-center">
              <div className="flex justify-center items-center w-16 h-16 bg-primary-600 text-white rounded-full text-2xl font-bold mx-auto mb-4">
                3
              </div>
              <h3 className="text-xl font-medium text-gray-900 mb-2">
                Receive & Enjoy
              </h3>
              <p className="text-gray-600">
                Get your order delivered quickly and securely
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Badges Section */}
      <section className="py-12 bg-primary-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold">
              Why Shop With USDT Store?
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Low Transaction Fees</h3>
              <p className="text-primary-200">
                Save on payment processing with USDT
              </p>
            </div>

            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Instant Confirmation</h3>
              <p className="text-primary-200">
                Real-time payment verification
              </p>
            </div>

            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Global Access</h3>
              <p className="text-primary-200">
                Shop from anywhere in the world
              </p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}