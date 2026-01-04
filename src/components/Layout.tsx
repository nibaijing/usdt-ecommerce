import { ReactNode } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { ShoppingCart, User, LogOut, Package } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center">
              <Package className="h-8 w-8 text-primary-600" />
              <span className="ml-2 text-xl font-bold text-gray-900">
                USDT Store
              </span>
            </Link>

            {/* Navigation */}
            <nav className="hidden md:flex space-x-8">
              <Link
                href="/"
                className="text-gray-700 hover:text-primary-600 px-3 py-2 text-sm font-medium"
              >
                首页
              </Link>
              <Link
                href="/products"
                className="text-gray-700 hover:text-primary-600 px-3 py-2 text-sm font-medium"
              >
                商品
              </Link>
              <Link
                href="/categories"
                className="text-gray-700 hover:text-primary-600 px-3 py-2 text-sm font-medium"
              >
                分类
              </Link>
            </nav>

            {/* User Actions */}
            <div className="flex items-center space-x-4">
              <Link
                href="/cart"
                className="text-gray-700 hover:text-primary-600 p-2"
              >
                <ShoppingCart className="h-6 w-6" />
              </Link>

              {user ? (
                <div className="flex items-center space-x-2">
                  <Link
                    href="/profile"
                    className="flex items-center space-x-1 text-gray-700 hover:text-primary-600"
                  >
                    <User className="h-5 w-5" />
                    <span className="text-sm font-medium">
                      {user.firstName || user.username}
                    </span>
                  </Link>
                  <button
                    onClick={logout}
                    className="text-gray-700 hover:text-primary-600 p-2"
                  >
                    <LogOut className="h-5 w-5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Link
                    href="/login"
                    className="text-gray-700 hover:text-primary-600 px-3 py-2 text-sm font-medium"
                  >
                    登录
                  </Link>
                  <Link
                    href="/register"
                    className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-primary-700"
                  >
                    注册
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center">
                <Package className="h-8 w-8 text-primary-400" />
                <span className="ml-2 text-xl font-bold">
                  USDT Store
                </span>
              </div>
              <p className="mt-2 text-gray-400 text-sm">
                安全可靠的USDT购物平台
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                快速链接
              </h3>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link href="/" className="text-gray-400 hover:text-white text-sm">
                    首页
                  </Link>
                </li>
                <li>
                  <Link href="/products" className="text-gray-400 hover:text-white text-sm">
                    商品
                  </Link>
                </li>
                <li>
                  <Link href="/categories" className="text-gray-400 hover:text-white text-sm">
                    分类
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                账户
              </h3>
              <ul className="mt-4 space-y-2">
                <li>
                  <Link href="/profile" className="text-gray-400 hover:text-white text-sm">
                    个人中心
                  </Link>
                </li>
                <li>
                  <Link href="/orders" className="text-gray-400 hover:text-white text-sm">
                    订单历史
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className="text-gray-400 hover:text-white text-sm">
                    购物车
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-300 uppercase tracking-wider">
                支付方式
              </h3>
              <ul className="mt-4 space-y-2">
                <li className="text-gray-400 text-sm">USDT (ERC20)</li>
                <li className="text-gray-400 text-sm">USDT (TRC20)</li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-800">
            <p className="text-center text-gray-400 text-sm">
              © 2024 USDT Store. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}