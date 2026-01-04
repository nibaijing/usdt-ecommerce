import Image from 'next/image';
import Link from 'next/link';
import { Product } from '@/types';
import { ShoppingCart, Star } from 'lucide-react';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  const { user } = useAuth();

  const handleAddToCart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!user) {
      window.location.href = '/login';
      return;
    }

    try {
      await addToCart(product.id, 1);
    } catch (error) {
      console.error('Failed to add to cart:', error);
    }
  };

  const discountPercentage = product.comparePrice
    ? Math.round(((Number(product.comparePrice) - Number(product.price)) / Number(product.comparePrice)) * 100)
    : 0;

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200">
      <Link href={`/product/${product.slug}`}>
        <div className="relative">
          {/* Product Image */}
          <div className="relative h-48 w-full">
            {product.image ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover rounded-t-lg"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            ) : (
              <div className="h-full w-full bg-gray-200 rounded-t-lg flex items-center justify-center">
                <span className="text-gray-400 text-sm">No Image</span>
              </div>
            )}
            
            {/* Discount Badge */}
            {discountPercentage > 0 && (
              <div className="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded-md text-xs font-semibold">
                -{discountPercentage}%
              </div>
            )}

            {/* Stock Status */}
            {product.trackStock && product.stock <= 5 && (
              <div className="absolute top-2 right-2 bg-orange-500 text-white px-2 py-1 rounded-md text-xs font-semibold">
                {product.stock === 0 ? 'Sold Out' : `Only ${product.stock} left`}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="p-4">
            {/* Category */}
            <p className="text-xs text-gray-500 mb-1">
              {product.category.name}
            </p>

            {/* Product Name */}
            <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">
              {product.name}
            </h3>

            {/* Product Description */}
            {product.shortDesc && (
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                {product.shortDesc}
              </p>
            )}

            {/* Rating */}
            <div className="flex items-center mb-3">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < 4
                        ? 'text-yellow-400 fill-current'
                        : 'text-gray-300'
                    }`}
                  />
                ))}
              </div>
              <span className="ml-2 text-sm text-gray-600">(4.0)</span>
            </div>

            {/* Price */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <div className="flex items-center">
                  <span className="text-lg font-bold text-gray-900">
                    ${Number(product.price).toFixed(2)}
                  </span>
                  <span className="text-sm text-gray-500 ml-1">USDT</span>
                </div>
                {product.comparePrice && (
                  <span className="text-sm text-gray-500 line-through">
                    ${Number(product.comparePrice).toFixed(2)} USDT
                  </span>
                )}
              </div>
            </div>

            {/* Tags */}
            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-3">
                {product.tags.slice(0, 3).map((tag, index) => (
                  <span
                    key={index}
                    className="inline-block bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </Link>

        {/* Add to Cart Button */}
        <div className="px-4 pb-4">
          <button
            onClick={handleAddToCart}
            disabled={!user || (product.trackStock && product.stock === 0)}
            className={`w-full flex items-center justify-center px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              !user
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : product.trackStock && product.stock === 0
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {product.trackStock && product.stock === 0
              ? 'Sold Out'
              : 'Add to Cart'}
          </button>
        </div>
      </Link>
    </div>
  );
}