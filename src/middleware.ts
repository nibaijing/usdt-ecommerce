import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 不需要认证的路径
  const publicPaths = [
    '/',
    '/login',
    '/register',
    '/products',
    '/product/[slug]',
    '/category/[slug]',
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/refresh',
    '/api/products',
    '/api/categories',
  ];

  // 管理员路径
  const adminPaths = [
    '/admin',
    '/admin/',
    '/admin/dashboard',
    '/admin/products',
    '/admin/orders',
    '/admin/users',
    '/admin/settings',
  ];

  // API路径
  const apiPaths = [
    '/api/admin',
    '/api/user',
    '/api/cart',
    '/api/orders',
    '/api/payments',
  ];

  // 检查是否是公共路径
  const isPublicPath = publicPaths.some(path => {
    if (path.includes('[')) {
      // 处理动态路由
      const regex = new RegExp(path.replace(/\[.*?\]/g, '[^/]+'));
      return regex.test(pathname);
    }
    return pathname === path || pathname.startsWith(path + '/');
  });

  // 检查是否是管理员路径
  const isAdminPath = adminPaths.some(path => 
    pathname === path || pathname.startsWith(path + '/')
  );

  // 检查是否是受保护的API路径
  const isProtectedApiPath = apiPaths.some(path => 
    pathname.startsWith(path)
  );

  // 如果是公共路径，直接通过
  if (isPublicPath && !isAdminPath && !isProtectedApiPath) {
    return NextResponse.next();
  }

  // 获取Authorization头
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : request.cookies.get('auth-token')?.value;

  // 如果没有令牌且需要认证，重定向到登录页
  if (!token) {
    if (isAdminPath || isProtectedApiPath) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Unauthorized' },
          { status: 401 }
        );
      }
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  try {
    // 验证令牌
    const user = await AuthService.verifyToken(token);

    if (!user) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Invalid token' },
          { status: 401 }
        );
      }
      return NextResponse.redirect(new URL('/login', request.url));
    }

    // 检查管理员权限
    if (isAdminPath && user.role !== 'ADMIN') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }
      return NextResponse.redirect(new URL('/', request.url));
    }

    // 在请求头中添加用户信息
    const response = NextResponse.next();
    response.headers.set('x-user-id', user.id);
    response.headers.set('x-user-role', user.role);

    return response;
  } catch (error) {
    console.error('Middleware error:', error);
    
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'Authentication failed' },
        { status: 401 }
      );
    }
    
    return NextResponse.redirect(new URL('/login', request.url));
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files)
     */
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};