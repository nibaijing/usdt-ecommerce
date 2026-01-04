import { Metadata } from 'next';
import { Layout } from '@/components/Layout';
import { ProductCard } from '@/components/ProductCard';
import { ProductService } from '@/lib/product';
import { ProductFilter } from '@/types';
import { Search, Filter, Grid, List } from 'lucide-react';

interface ProductsPageProps {
  searchParams: {
    search?: string;
    category?: string;
    minPrice?: string;
    maxPrice?: string;
    sortBy?: string;
    sortOrder?: string;
    page?: string;
    limit?: string;
  };
}

export const metadata: Metadata = {
  title: 'Products - USDT Store',
  description: 'Browse our collection of products available for purchase with USDT',
};

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  // Parse search parameters
  const filter: ProductFilter = {
    search: searchParams.search,
    categoryId: searchParams.category,
    minPrice: searchParams.minPrice ? Number(searchParams.minPrice) : undefined,
    maxPrice: searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined,
    sortBy: searchParams.sortBy as any,
    sortOrder: searchParams.sortOrder as any,
  };

  const page = Number(searchParams.page) || 1;
  const limit = Number(searchParams.limit) || 12;

  // Fetch products
  const result = await ProductService.getProducts(filter, page, limit);

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Filters Sidebar */}
        <div className="lg:w-64">
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center mb-4">
              <Filter className="h-5 w-5 mr-2" />
              <h2 className="text-lg font-medium text-gray-900">Filters</h2>
            </div>

            {/* Search Filter */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Search</h3>
              <input
                type="text"
                name="search"
                defaultValue={searchParams.search}
                placeholder="Search products..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Category Filter */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Category</h3>
              <select
                name="category"
                defaultValue={searchParams.category}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">All Categories</option>
                {/* Categories will be loaded via API */}
              </select>
            </div>

            {/* Price Range */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Price Range</h3>
              <div className="space-y-2">
                <input
                  type="number"
                  name="minPrice"
                  placeholder="Min price"
                  defaultValue={searchParams.minPrice}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
                <input
                  type="number"
                  name="maxPrice"
                  placeholder="Max price"
                  defaultValue={searchParams.maxPrice}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            {/* Sort Options */}
            <div className="mb-6">
              <h3 className="text-sm font-medium text-gray-900 mb-2">Sort By</h3>
              <select
                name="sortBy"
                defaultValue={searchParams.sortBy}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="">Default</option>
                <option value="name">Name</option>
                <option value="price">Price</option>
                <option value="createdAt">Newest</option>
              </select>
              <select
                name="sortOrder"
                defaultValue={searchParams.sortOrder}
                className="w-full mt-2 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="asc">A-Z / Low to High</option>
                <option value="desc">Z-A / High to Low</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-primary-600 text-white px-4 py-2 rounded-md hover:bg-primary-700"
            >
              Apply Filters
            </button>
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex-1">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Products</h1>
              <p className="text-gray-600 mt-1">
                Showing {result.data.length} of {result.pagination.total} products
              </p>
            </div>

            {/* View Toggle */}
            <div className="flex items-center space-x-2">
              <button className="p-2 text-gray-600 hover:text-primary-600">
                <Grid className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-400 hover:text-primary-600">
                <List className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Products Grid */}
          {result.data.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {result.data.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <div className="text-gray-400 mb-4">
                <Search className="h-12 w-12 mx-auto" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No products found
              </h3>
              <p className="text-gray-600">
                Try adjusting your filters or search terms
              </p>
            </div>
          )}

          {/* Pagination */}
          {result.pagination.totalPages > 1 && (
            <div className="mt-8 flex justify-center">
              <nav className="flex space-x-2">
                {result.pagination.hasPrev && (
                  <a
                    href={`/products?page=${page - 1}`}
                    className="px-3 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Previous
                  </a>
                )}

                {[...Array(result.pagination.totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  const isCurrent = pageNum === page;
                  return (
                    <a
                      key={pageNum}
                      href={`/products?page=${pageNum}`}
                      className={`px-3 py-2 text-sm border rounded-md ${
                        isCurrent
                          ? 'bg-primary-600 text-white border-primary-600'
                          : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </a>
                  );
                })}

                {result.pagination.hasNext && (
                  <a
                    href={`/products?page=${page + 1}`}
                    className="px-3 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  >
                    Next
                  </a>
                )}
              </nav>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}