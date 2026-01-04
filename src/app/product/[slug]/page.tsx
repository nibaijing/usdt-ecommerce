import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { Layout } from '@/components/Layout';
import { ProductCard } from '@/components/ProductCard';
import { ProductService } from '@/types';
import { ShoppingCart, Heart, Share2, Star, Truck, Shield, RefreshCw } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';

interface ProductPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await ProductService.getProductBySlug(params.slug);

  if (!product) {
    return {
      title: 'Product Not Found',
    };
  }

  return {
    title: `${product.name} - USDT Store`,
    description: product.shortDesc || product.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await ProductService.getProductBySlug(params.slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await ProductService.getRelatedProducts(product.id);

  const discountPercentage = product.comparePrice
    ? Math.round(((Number(product.comparePrice) - Number(product.price)) / Number(product.comparePrice)) * 100)
    : 0;

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Product Images */}
          <div className="space-y-4">
            {/* Main Image */}
            <div className="relative h-96 bg-gray-100 rounded-lg overflow-hidden">
              {product.image ? (
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center">
                  <span className="text-gray-400">No Image</span>
                </div>
              )}

              {/* Discount Badge */}
              {discountPercentage > 0 && (
                <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-md text-sm font-semibold">
                  -{discountPercentage}%
                </div>
              )}
            </div>

            {/* Thumbnail Images */}
            {product.images && product.images.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {[product.image, ...product.images.slice(0, 3)].map((image, index) => (
                  <div key={index} className="relative h-20 bg-gray-100 rounded-md overflow-hidden">
                    <Image
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Title and Price */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900">{product.name}</h1>
              <p className="text-sm text-gray-500 mt-1">SKU: {product.sku}</p>
              
              {/* Rating */}
              <div className="flex items-center mt-2">
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < 4 ? 'text-yellow-400 fill-current' : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="ml-2 text-sm text-gray-600">(4.0 out of 5)</span>
                <span className="ml-2 text-sm text-gray-500">(123 reviews)</span>
              </div>

              {/* Price */}
              <div className="mt-4">
                <div className="flex items-baseline">
                  <span className="text-3xl font-bold text-gray-900">
                    ${Number(product.price).toFixed(2)}
                  </span>
                  <span className="ml-2 text-sm text-gray-500">USDT</span>
                </div>
                {product.comparePrice && (
                  <div className="mt-1">
                    <span className="text-lg text-gray-500 line-through">
                      ${Number(product.comparePrice).toFixed(2)} USDT
                    </span>
                    <span className="ml-2 text-sm text-green-600 font-semibold">
                      Save {discountPercentage}%
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Description</h3>
              <div className="prose max-w-none">
                <p className="text-gray-600">
                  {product.description || product.shortDesc}
                </p>
              </div>
            </div>

            {/* Product Features */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">Features</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-center space-x-2">
                  <Truck className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-gray-600">Free Shipping</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Shield className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-gray-600">Secure Payment</span>
                </div>
                <div className="flex items-center space-x-2">
                  <RefreshCw className="h-5 w-5 text-green-600" />
                  <span className="text-sm text-gray-600">30-Day Return</span>
                </div>
              </div>
            </div>

            {/* Stock Status */}
            <div className="border-t pt-4">
              {product.trackStock && (
                <div className="flex items-center space-x-2 mb-4">
                  <div className={`h-2 w-2 rounded-full ${
                    product.stock > 10 ? 'bg-green-500' : 
                    product.stock > 0 ? 'bg-yellow-500' : 'bg-red-500'
                  }`} />
                  <span className="text-sm text-gray-600">
                    {product.stock > 10 ? 'In Stock' : 
                     product.stock > 0 ? `Only ${product.stock} left` : 'Out of Stock'}
                  </span>
                </div>
              )}

              {/* Add to Cart */}
              <ProductAddToCart product={product} />
            </div>

            {/* Share and Wishlist */}
            <div className="flex items-center space-x-4 border-t pt-4">
              <button className="flex items-center space-x-2 text-gray-600 hover:text-primary-600">
                <Heart className="h-5 w-5" />
                <span className="text-sm">Add to Wishlist</span>
              </button>
              <button className="flex items-center space-x-2 text-gray-600 hover:text-primary-600">
                <Share2 className="h-5 w-5" />
                <span className="text-sm">Share</span>
              </button>
            </div>
          </div>
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-8">Related Products</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard key={relatedProduct.id} product={relatedProduct} />
              ))}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

// Product Add to Cart Component
function ProductAddToCart({ product }: { product: any }) {
  const { addToCart } = useCart();
  const { user } = useAuth();

  const handleAddToCart = async () => {
    if (!user) {
      window.location.href = '/login';
      return;
    }

    if (product.trackStock && product.stock === 0) {
      return;
    }

    try {
      await addToCart(product.id, 1);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  return (
    <button
      onClick={handleAddToCart}
      disabled={!user || (product.trackStock && product.stock === 0)}
      className={`w-full flex items-center justify-center px-6 py-3 rounded-md text-base font-medium transition-colors ${
        !user
          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
          : product.trackStock && product.stock === 0
          ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
          : 'bg-primary-600 text-white hover:bg-primary-700'
      }`}
    >
      <ShoppingCart className="h-5 w-5 mr-2" />
      {product.trackStock && product.stock === 0
        ? 'Out of Stock'
        : !user
        ? 'Login to Purchase'
        : 'Add to Cart'}
    </button>
  );
}