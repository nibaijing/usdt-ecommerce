// 用户相关类型
export interface User {
  id: string;
  email: string;
  username: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatar?: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  USER = 'USER',
  ADMIN = 'ADMIN',
}

export interface Address {
  id: string;
  userId: string;
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  isDefault: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// 商品相关类型
export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  shortDesc?: string;
  sku: string;
  price: number;
  comparePrice?: number;
  cost?: number;
  image?: string;
  images: string[];
  trackStock: boolean;
  stock: number;
  minStock: number;
  weight?: number;
  dimensions?: string;
  tags: string[];
  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;
  categoryId: string;
  category: Category;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  isActive: boolean;
  sortOrder: number;
  products: Product[];
  createdAt: Date;
  updatedAt: Date;
}

// 购物车相关类型
export interface CartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  product: Product;
  createdAt: Date;
  updatedAt: Date;
}

export interface Cart {
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
}

// 订单相关类型
export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  status: OrderStatus;
  currency: string;
  subtotal: number;
  taxAmount: number;
  shippingAmount: number;
  discountAmount: number;
  totalAmount: number;
  shippingAddress: any;
  notes?: string;
  orderItems: OrderItem[];
  payments: Payment[];
  user: User;
  createdAt: Date;
  updatedAt: Date;
}

export enum OrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  PROCESSING = 'PROCESSING',
  SHIPPED = 'SHIPPED',
  DELIVERED = 'DELIVERED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  price: number;
  productName: string;
  productImage?: string;
  order: Order;
  product: Product;
  createdAt: Date;
}

// 支付相关类型
export interface Payment {
  id: string;
  orderId: string;
  userId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  transactionHash?: string;
  blockNumber?: bigint;
  confirmations: number;
  fromAddress?: string;
  toAddress: string;
  network: Network;
  gasUsed?: string;
  gasPrice?: string;
  timeoutAt?: Date;
  confirmedAt?: Date;
  order: Order;
  user: User;
  createdAt: Date;
  updatedAt: Date;
}

export enum PaymentStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  CONFIRMED = 'CONFIRMED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  TIMEOUT = 'TIMEOUT',
}

export enum PaymentMethod {
  USDT_ERC20 = 'USDT_ERC20',
  USDT_TRC20 = 'USDT_TRC20',
  PAYPAL = 'PAYPAL',
}

export enum Network {
  ETHEREUM = 'ETHEREUM',
  TRON = 'TRON',
  PAYPAL = 'PAYPAL',
}

// 库存相关类型
export interface StockLog {
  id: string;
  productId: string;
  quantity: number;
  type: StockType;
  reason?: string;
  orderId?: string;
  product: Product;
  createdAt: Date;
}

export enum StockType {
  INBOUND = 'INBOUND',
  OUTBOUND = 'OUTBOUND',
  ADJUSTMENT = 'ADJUSTMENT',
  RETURN = 'RETURN',
}

// 认证相关类型
export interface Session {
  id: string;
  userId: string;
  token: string;
  refreshToken?: string;
  expiresAt: Date;
  isActive: boolean;
  userAgent?: string;
  ipAddress?: string;
  user: User;
  createdAt: Date;
  updatedAt: Date;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  username: string;
  password: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
  expiresAt: Date;
}

// API响应类型
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// 表单相关类型
export interface CheckoutForm {
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface ProductFilter {
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  tags?: string[];
  isFeatured?: boolean;
  search?: string;
  sortBy?: 'name' | 'price' | 'createdAt' | 'stock';
  sortOrder?: 'asc' | 'desc';
}

// 支付相关配置
export interface PaymentConfig {
  ethereum: {
    rpcUrl: string;
    privateKey: string;
    usdtContractAddress: string;
    minConfirmations: number;
  };
  tron: {
    rpcUrl: string;
    privateKey: string;
    usdtContractAddress: string;
    minConfirmations: number;
  };
  timeout: number; // 分钟
  checkInterval: number; // 秒
}

// 系统设置类型
export interface Setting {
  id: string;
  key: string;
  value: string;
  type: 'string' | 'number' | 'boolean' | 'json';
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

// 错误类型
export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

// WebSocket消息类型
export interface WebSocketMessage {
  type: 'payment_status' | 'order_status' | 'stock_alert';
  data: any;
  timestamp: Date;
}

// 统计数据类型
export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalUsers: number;
  totalProducts: number;
  recentOrders: Order[];
  topProducts: Product[];
  paymentStats: {
    usdtPayments: number;
    pendingPayments: number;
    completedPayments: number;
  };
}