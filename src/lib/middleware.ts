import { NextRequest, NextResponse } from 'next/server';
import { SecurityService, rateLimitConfigs } from '@/lib/security';
import { auth } from '@/lib/auth';
import { securityMonitor } from '@/lib/security-monitoring';

// 创建速率限制中间件
export function createRateLimiter(config: any) {
  const requests = new Map();

  return async (request: NextRequest) => {
    const ip = request.ip || 'unknown';
    const now = Date.now();
    const windowMs = config.windowMs;
    const max = config.max;

    // 清理过期记录
    for (const [key, data] of requests.entries()) {
      if (now - data.timestamp > windowMs) {
        requests.delete(key);
      }
    }

    // 检查当前IP的请求次数
    const current = requests.get(ip);
    if (current && current.count >= max) {
      return NextResponse.json(
        { 
          error: config.message.error,
          retryAfter: Math.ceil((windowMs - (now - current.timestamp)) / 1000)
        },
        { 
          status: 429,
          headers: {
            'Retry-After': String(Math.ceil((windowMs - (now - current.timestamp)) / 1000))
          }
        }
      );
    }

    // 记录当前请求
    if (current) {
      current.count++;
    } else {
      requests.set(ip, { count: 1, timestamp: now });
    }

    return null; // 继续处理请求
  };
}

// 通用速率限制中间件
export const rateLimitMiddleware = createRateLimiter(rateLimitConfigs.general);
export const authRateLimitMiddleware = createRateLimiter(rateLimitConfigs.auth);
export const paymentRateLimitMiddleware = createRateLimiter(rateLimitConfigs.payment);
export const searchRateLimitMiddleware = createRateLimiter(rateLimitConfigs.search);

// API安全中间件
export function apiSecurityMiddleware(request: NextRequest) {
  // 检查安全中间件
  const securityCheck = SecurityService.middleware(request);
  if (securityCheck) return securityCheck;

  // 检查请求方法
  const allowedMethods = ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'];
  if (!allowedMethods.includes(request.method)) {
    return NextResponse.json(
      { error: 'Method not allowed' },
      { status: 405 }
    );
  }

  // 检查请求大小
  const contentLength = request.headers.get('content-length');
  if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) { // 10MB限制
    return NextResponse.json(
      { error: 'Request too large' },
      { status: 413 }
    );
  }

  return null; // 继续处理
}

// 输入验证中间件
export function validationMiddleware(schema: any) {
  return async (request: NextRequest) => {
    try {
      const body = await request.json();
      const validation = SecurityService.validateInput(schema, body);
      
      if (!validation.success) {
        return NextResponse.json(
          { 
            error: 'Validation failed',
            details: validation.errors
          },
          { status: 400 }
        );
      }

      // 将验证后的数据附加到请求
      (request as any).validatedData = validation.data;
      return null;
    } catch (error) {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      );
    }
  };
}

// 日志记录中间件
export function loggingMiddleware(request: NextRequest) {
  const start = Date.now();
  const clientInfo = SecurityService.getClientInfo(request);

  // 记录请求日志
  console.log('API Request:', {
    method: request.method,
    url: request.url,
    ip: clientInfo.ip,
    userAgent: clientInfo.userAgent,
    referer: clientInfo.referer,
    timestamp: new Date().toISOString(),
  });

  // 返回响应处理函数
  return (response: NextResponse) => {
    const duration = Date.now() - start;
    
    console.log('API Response:', {
      method: request.method,
      url: request.url,
      status: response.status,
      duration: `${duration}ms`,
      ip: clientInfo.ip,
      timestamp: new Date().toISOString(),
    });

    return response;
  };
}

// 错误处理中间件
export function errorHandlerMiddleware(error: any) {
  console.error('API Error:', {
    message: error.message,
    stack: error.stack,
    timestamp: new Date().toISOString(),
  });

  // 不暴露敏感错误信息
  if (process.env.NODE_ENV === 'production') {
    delete error.stack;
  }

  return NextResponse.json(
    { 
      error: 'Internal server error',
      ...(process.env.NODE_ENV !== 'production' && { details: error.message })
    },
    { status: 500 }
  );
}

// CORS中间件
export function corsMiddleware(request: NextRequest) {
  const origin = request.headers.get('origin');
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'];

  // 检查Origin是否被允许
  if (origin && !allowedOrigins.includes(origin)) {
    return NextResponse.json(
      { error: 'CORS policy violation' },
      { status: 403 }
    );
  }

  return null;
}

// 增强的认证中间件
export async function enhancedAuthMiddleware(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('auth-token')?.value;
    const token = authHeader?.startsWith('Bearer ') 
      ? authHeader.substring(7) 
      : cookieToken;

    if (!token) {
      securityMonitor.logSecurityEvent(
        'AUTH_ATTEMPT',
        'LOW',
        'Missing authentication token',
        request.ip || 'unknown',
        request.headers.get('user-agent') || undefined
      );
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const user = await auth.verifyToken(token);
    if (!user) {
      securityMonitor.logSecurityEvent(
        'AUTH_ATTEMPT',
        'MEDIUM',
        'Invalid authentication token',
        request.ip || 'unknown',
        request.headers.get('user-agent') || undefined
      );
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    // 检查用户是否被禁用
    if (user.isActive === false) {
      securityMonitor.logSecurityEvent(
        'SUSPICIOUS_ACTIVITY',
        'HIGH',
        'Attempted access by disabled user',
        request.ip || 'unknown',
        request.headers.get('user-agent') || undefined,
        user.id
      );
      return NextResponse.json(
        { error: 'Account disabled' },
        { status: 403 }
      );
    }

    // 记录成功的认证
    securityMonitor.logSecurityEvent(
      'AUTH_ATTEMPT',
      'LOW',
      'Successful authentication',
      request.ip || 'unknown',
      request.headers.get('user-agent') || undefined,
      user.id
    );

    return null;
  } catch (error) {
    securityMonitor.logSecurityEvent(
      'AUTH_ATTEMPT',
      'MEDIUM',
      `Authentication error: ${error}`,
      request.ip || 'unknown',
      request.headers.get('user-agent') || undefined
    );
    return NextResponse.json(
      { error: 'Authentication failed' },
      { status: 401 }
    );
  }
}

// 支付安全中间件
export async function paymentSecurityMiddleware(request: NextRequest) {
  const clientInfo = SecurityService.getClientInfo(request);
  
  // 检查可疑活动
  if (clientInfo.isSuspicious) {
    securityMonitor.logSecurityEvent(
      'SUSPICIOUS_ACTIVITY',
      'HIGH',
      'Payment attempt from suspicious IP',
      clientInfo.ip,
      clientInfo.userAgent
    );
    return NextResponse.json(
      { error: 'Access denied' },
      { status: 403 }
    );
  }

  // 验证支付相关参数
  const url = request.url;
  if (url.includes('/api/payments')) {
    // 检查支付金额是否合理
    if (request.method === 'POST') {
      try {
        const body = await request.clone().json();
        if (body.amount && (body.amount < 0.01 || body.amount > 100000)) {
          securityMonitor.logSecurityEvent(
            'PAYMENT_SECURITY',
            'MEDIUM',
            `Suspicious payment amount: ${body.amount}`,
            clientInfo.ip,
            clientInfo.userAgent
          );
          return NextResponse.json(
            { error: 'Invalid payment amount' },
            { status: 400 }
          );
        }
      } catch (error) {
        // 忽略JSON解析错误，由其他中间件处理
      }
    }
  }

  return null;
}

// 管理员权限中间件
export async function adminMiddleware(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const cookieToken = request.cookies.get('auth-token')?.value;
  const token = authHeader?.startsWith('Bearer ') 
    ? authHeader.substring(7) 
    : cookieToken;

  if (!token) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }

  const user = await auth.verifyToken(token);
  if (!user || user.role !== 'ADMIN') {
    securityMonitor.logSecurityEvent(
      'SUSPICIOUS_ACTIVITY',
      'HIGH',
      'Unauthorized admin access attempt',
      request.ip || 'unknown',
      request.headers.get('user-agent') || undefined,
      user?.id
    );
    return NextResponse.json(
      { error: 'Insufficient permissions' },
      { status: 403 }
    );
  }

  return null;
}

// 组合中间件
export function createMiddleware(middlewares: Array<(req: NextRequest) => Promise<NextResponse | null | void>>) {
  return async (request: NextRequest): Promise<NextResponse | null> => {
    for (const middleware of middlewares) {
      try {
        const result = await middleware(request);
        if (result) {
          return result;
        }
      } catch (error) {
        console.error('Middleware error:', error);
        return errorHandlerMiddleware(error);
      }
    }
    return null;
  };
}

// API路由专用的组合中间件
export const apiMiddleware = createMiddleware([
  corsMiddleware,
  apiSecurityMiddleware,
  loggingMiddleware,
]);

// 认证API中间件
export const authApiMiddleware = createMiddleware([
  corsMiddleware,
  apiSecurityMiddleware,
  authRateLimitMiddleware,
  enhancedAuthMiddleware,
  loggingMiddleware,
]);

// 支付API中间件
export const paymentApiMiddleware = createMiddleware([
  corsMiddleware,
  apiSecurityMiddleware,
  paymentRateLimitMiddleware,
  paymentSecurityMiddleware,
  loggingMiddleware,
]);

// 管理员API中间件
export const adminApiMiddleware = createMiddleware([
  corsMiddleware,
  apiSecurityMiddleware,
  authRateLimitMiddleware,
  adminMiddleware,
  loggingMiddleware,
]);

// 带验证的API中间件
export function validatedApiMiddleware(schema: any) {
  return createMiddleware([
    corsMiddleware,
    apiSecurityMiddleware,
    rateLimitMiddleware,
    validationMiddleware(schema),
    loggingMiddleware,
  ]);
}

// 错误处理包装器
export function withErrorHandler(handler: (req: NextRequest) => Promise<NextResponse>) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      return await handler(request);
    } catch (error) {
      console.error('API Error:', error);
      return errorHandlerMiddleware(error);
    }
  };
}

// 安全的API处理器包装器
export function secureHandler(
  handler: (req: NextRequest, context?: any) => Promise<NextResponse>,
  options: {
    requireAuth?: boolean;
    requireAdmin?: boolean;
    requirePaymentSecurity?: boolean;
    validationSchema?: any;
    rateLimit?: 'general' | 'auth' | 'payment';
  } = {}
) {
  return withErrorHandler(async (request: NextRequest, context?: any) => {
    // 构建中间件链
    const middlewares: Array<(req: NextRequest) => Promise<NextResponse | null | void>> = [];

    // 基础安全中间件
    middlewares.push(corsMiddleware, apiSecurityMiddleware);

    // 速率限制
    if (options.rateLimit) {
      switch (options.rateLimit) {
        case 'auth':
          middlewares.push(authRateLimitMiddleware);
          break;
        case 'payment':
          middlewares.push(paymentRateLimitMiddleware);
          break;
        default:
          middlewares.push(rateLimitMiddleware);
      }
    }

    // 认证检查
    if (options.requireAuth) {
      middlewares.push(enhancedAuthMiddleware);
    }

    // 管理员权限检查
    if (options.requireAdmin) {
      middlewares.push(adminMiddleware);
    }

    // 支付安全检查
    if (options.requirePaymentSecurity) {
      middlewares.push(paymentSecurityMiddleware);
    }

    // 输入验证
    if (options.validationSchema) {
      middlewares.push(validationMiddleware(options.validationSchema));
    }

    // 日志记录
    middlewares.push(loggingMiddleware);

    // 执行中间件链
    for (const middleware of middlewares) {
      const result = await middleware(request);
      if (result) {
        return result;
      }
    }

    // 执行处理器
    return await handler(request, context);
  });
}