import rateLimit from 'express-rate-limit';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// 输入验证schemas
export const validationSchemas = {
  // 用户注册验证
  register: z.object({
    email: z.string().email('Invalid email format'),
    username: z.string()
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be at most 20 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
    password: z.string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain at least one uppercase letter, one lowercase letter, and one number'),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format').optional(),
  }),

  // 用户登录验证
  login: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(1, 'Password is required'),
  }),

  // 商品创建验证
  createProduct: z.object({
    name: z.string().min(1, 'Product name is required').max(200, 'Product name too long'),
    slug: z.string().min(1, 'Product slug is required').max(200, 'Product slug too long'),
    description: z.string().optional(),
    shortDesc: z.string().max(500, 'Short description too long').optional(),
    sku: z.string().min(1, 'SKU is required').max(100, 'SKU too long'),
    price: z.number().min(0, 'Price must be non-negative'),
    comparePrice: z.number().min(0, 'Compare price must be non-negative').optional(),
    cost: z.number().min(0, 'Cost must be non-negative').optional(),
    categoryId: z.string().min(1, 'Category is required'),
    trackStock: z.boolean().default(true),
    stock: z.number().min(0, 'Stock must be non-negative').default(0),
    minStock: z.number().min(0, 'Min stock must be non-negative').default(1),
    weight: z.number().min(0, 'Weight must be non-negative').optional(),
    dimensions: z.string().optional(),
    tags: z.array(z.string()).default([]),
    isActive: z.boolean().default(true),
    isFeatured: z.boolean().default(false),
  }),

  // 订单创建验证
  createOrder: z.object({
    shippingAddress: z.object({
      street: z.string().min(1, 'Street address is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      zipCode: z.string().min(1, 'ZIP code is required'),
      country: z.string().min(1, 'Country is required'),
    }),
    paymentMethod: z.enum(['USDT_ERC20', 'USDT_TRC20'], {
      errorMap: () => ({ message: 'Invalid payment method' }),
    }),
    notes: z.string().max(1000, 'Notes too long').optional(),
  }),

  // 支付验证
  createPayment: z.object({
    orderId: z.string().min(1, 'Order ID is required'),
    amount: z.number().positive('Amount must be positive'),
    paymentMethod: z.enum(['USDT_ERC20', 'USDT_TRC20'], {
      errorMap: () => ({ message: 'Invalid payment method' }),
    }),
  }),

  // 交易哈希验证
  transactionHash: z.object({
    paymentId: z.string().min(1, 'Payment ID is required'),
    transactionHash: z.string().min(1, 'Transaction hash is required'),
    fromAddress: z.string().min(1, 'From address is required'),
  }),
};

// 速率限制配置
export const rateLimitConfigs = {
  // 通用API限制
  general: rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 100, // 最多100个请求
    message: {
      error: 'Too many requests, please try again later.',
      retryAfter: 15 * 60, // 15分钟后重试
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),

  // 认证限制
  auth: rateLimit({
    windowMs: 15 * 60 * 1000, // 15分钟
    max: 10, // 最多10次认证尝试
    message: {
      error: 'Too many authentication attempts, please try again later.',
      retryAfter: 15 * 60,
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),

  // 支付限制
  payment: rateLimit({
    windowMs: 60 * 1000, // 1分钟
    max: 5, // 最多5次支付请求
    message: {
      error: 'Too many payment requests, please try again later.',
      retryAfter: 60,
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),

  // 搜索限制
  search: rateLimit({
    windowMs: 60 * 1000, // 1分钟
    max: 30, // 最多30次搜索请求
    message: {
      error: 'Too many search requests, please try again later.',
      retryAfter: 60,
    },
    standardHeaders: true,
    legacyHeaders: false,
  }),
};

// 输入清理和验证
export class SecurityService {
  // 清理HTML标签
  static sanitizeHtml(input: string): string {
    return input
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi, '')
      .replace(/<object\b[^<]*(?:(?!<\/object>)<[^<]*)*<\/object>/gi, '')
      .replace(/<embed\b[^<]*(?:(?!<\/embed>)<[^<]*)*<\/embed>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '');
  }

  // 转义HTML特殊字符
  static escapeHtml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;');
  }

  // 验证和清理输入
  static validateInput<T>(schema: z.ZodSchema<T>, data: unknown): {
    success: boolean;
    data?: T;
    errors?: string[];
  } {
    try {
      const validated = schema.parse(data);
      return { success: true, data: validated };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => `${err.path.join('.')}: ${err.message}`);
        return { success: false, errors };
      }
      return { success: false, errors: ['Invalid input data'] };
    }
  }

  // 检查SQL注入模式
  static detectSqlInjection(input: string): boolean {
    const sqlPatterns = [
      /(\s|^)(select|insert|update|delete|drop|create|alter|exec|execute|union|script|javascript)(\s|$)/i,
      /(--|\/\*|\*\/|;|'|")/,
      /(or|and)\s+\d+\s*=\s*\d+/i,
      /(or|and)\s+['"`]?[^'"`]*['"`]?\s*=\s*['"`]?[^'"`]*['"`]?/i,
    ];

    return sqlPatterns.some(pattern => pattern.test(input));
  }

  // 检查XSS模式
  static detectXss(input: string): boolean {
    const xssPatterns = [
      /<script[^>]*>.*?<\/script>/gi,
      /<iframe[^>]*>.*?<\/iframe>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
      /<img[^>]*src[^>]*javascript:/gi,
      /<embed[^>]*type[^>]*application\/x-shockwave-flash/gi,
    ];

    return xssPatterns.some(pattern => pattern.test(input));
  }

  // 验证邮箱格式（增强版）
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    return emailRegex.test(email) && email.length <= 254;
  }

  // 验证手机号格式（国际）
  static isValidPhone(phone: string): boolean {
    const phoneRegex = /^\+?[1-9]\d{1,14}$/;
    return phoneRegex.test(phone);
  }

  // 验证加密货币地址格式
  static isValidCryptoAddress(address: string, network: 'ethereum' | 'tron'): boolean {
    if (network === 'ethereum') {
      // 以太坊地址验证
      return /^0x[a-fA-F0-9]{40}$/.test(address);
    } else if (network === 'tron') {
      // 波场地址验证
      return /^T[a-zA-Z0-9]{33}$/.test(address);
    }
    return false;
  }

  // 验证交易哈希格式
  static isValidTransactionHash(hash: string, network: 'ethereum' | 'tron'): boolean {
    if (network === 'ethereum') {
      // 以太坊交易哈希
      return /^0x[a-fA-F0-9]{64}$/.test(hash);
    } else if (network === 'tron') {
      // 波场交易哈希
      return /^[a-fA-F0-9]{64}$/.test(hash);
    }
    return false;
  }

  // 生成安全的随机字符串
  static generateSecureToken(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  // 验证密码强度
  static getPasswordStrength(password: string): {
    score: number;
    feedback: string[];
    isStrong: boolean;
  } {
    const feedback: string[] = [];
    let score = 0;

    if (password.length >= 8) score += 1;
    else feedback.push('Password should be at least 8 characters long');

    if (/[a-z]/.test(password)) score += 1;
    else feedback.push('Password should contain lowercase letters');

    if (/[A-Z]/.test(password)) score += 1;
    else feedback.push('Password should contain uppercase letters');

    if (/\d/.test(password)) score += 1;
    else feedback.push('Password should contain numbers');

    if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score += 1;
    else feedback.push('Password should contain special characters');

    return {
      score,
      feedback,
      isStrong: score >= 4,
    };
  }

  // 检查可疑IP
  static isSuspiciousIP(ip: string): boolean {
    // 这里可以集成IP信誉数据库
    const suspiciousPatterns = [
      /^10\./,     // 私有网络
      /^192\.168/, // 私有网络
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // 私有网络
      /^127\./,    // 本地回环
      /^169\.254/, // 链路本地
    ];

    return suspiciousPatterns.some(pattern => pattern.test(ip));
  }

  // 获取客户端信息
  static getClientInfo(request: NextRequest): {
    ip: string;
    userAgent: string;
    referer?: string;
    isSuspicious: boolean;
  } {
    const ip = request.ip || 
                request.headers.get('x-forwarded-for')?.split(',')[0] || 
                request.headers.get('x-real-ip') || 
                'unknown';
    
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const referer = request.headers.get('referer');
    const isSuspicious = this.isSuspiciousIP(ip);

    return {
      ip,
      userAgent,
      referer,
      isSuspicious,
    };
  }
}

// 安全中间件
export function securityMiddleware(request: NextRequest): NextResponse | null {
  const clientInfo = SecurityService.getClientInfo(request);

  // 如果是可疑IP，返回429状态
  if (clientInfo.isSuspicious) {
    return NextResponse.json(
      { error: 'Access denied' },
      { status: 429 }
    );
  }

  // 检查Content-Type
  const contentType = request.headers.get('content-type');
  if (request.method !== 'GET' && request.method !== 'DELETE' && 
      !contentType?.includes('application/json') && 
      !contentType?.includes('multipart/form-data')) {
    return NextResponse.json(
      { error: 'Invalid content type' },
      { status: 415 }
    );
  }

  // 继续处理请求
  return null;
}

// CORS配置
export const corsConfig = {
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'X-User-ID',
    'X-User-Role',
  ],
  credentials: true,
  maxAge: 86400, // 24小时
};