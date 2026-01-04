import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './prisma';
import { User, LoginCredentials, RegisterData, AuthResponse, Session } from '@/types';

export class AuthService {
  private static readonly JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret';
  private static readonly JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
  private static readonly SALT_ROUNDS = 12;

  // 用户注册
  static async register(data: RegisterData): Promise<AuthResponse> {
    // 检查邮箱是否已存在
    const existingUserByEmail = await prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUserByEmail) {
      throw new Error('Email already exists');
    }

    // 检查用户名是否已存在
    const existingUserByUsername = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (existingUserByUsername) {
      throw new Error('Username already exists');
    }

    // 加密密码
    const hashedPassword = await bcrypt.hash(data.password, this.SALT_ROUNDS);

    // 创建用户
    const user = await prisma.user.create({
      data: {
        email: data.email,
        username: data.username,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
      },
    });

    // 生成JWT令牌
    const token = this.generateToken(user.id);
    const refreshToken = this.generateRefreshToken(user.id);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7天后过期

    // 创建会话记录
    await prisma.session.create({
      data: {
        userId: user.id,
        token,
        refreshToken,
        expiresAt,
      },
    });

    return {
      user: this.sanitizeUser(user),
      token,
      refreshToken,
      expiresAt,
    };
  }

  // 用户登录
  static async login(credentials: LoginCredentials): Promise<AuthResponse> {
    // 查找用户
    const user = await prisma.user.findUnique({
      where: { email: credentials.email },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(credentials.password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid credentials');
    }

    // 生成JWT令牌
    const token = this.generateToken(user.id);
    const refreshToken = this.generateRefreshToken(user.id);
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // 创建会话记录
    await prisma.session.create({
      data: {
        userId: user.id,
        token,
        refreshToken,
        expiresAt,
      },
    });

    return {
      user: this.sanitizeUser(user),
      token,
      refreshToken,
      expiresAt,
    };
  }

  // 刷新令牌
  static async refreshToken(refreshToken: string): Promise<AuthResponse> {
    try {
      // 验证刷新令牌
      const decoded = jwt.verify(refreshToken, this.JWT_SECRET) as { userId: string };
      
      // 查找会话
      const session = await prisma.session.findFirst({
        where: {
          refreshToken,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
        include: { user: true },
      });

      if (!session || session.userId !== decoded.userId) {
        throw new Error('Invalid refresh token');
      }

      // 生成新的令牌
      const newToken = this.generateToken(session.userId);
      const newRefreshToken = this.generateRefreshToken(session.userId);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7);

      // 更新会话
      await prisma.session.update({
        where: { id: session.id },
        data: {
          token: newToken,
          refreshToken: newRefreshToken,
          expiresAt,
        },
      });

      return {
        user: this.sanitizeUser(session.user),
        token: newToken,
        refreshToken: newRefreshToken,
        expiresAt,
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  // 用户登出
  static async logout(token: string): Promise<void> {
    await prisma.session.updateMany({
      where: { token },
      data: { isActive: false },
    });
  }

  // 验证令牌
  static async verifyToken(token: string): Promise<User | null> {
    try {
      const decoded = jwt.verify(token, this.JWT_SECRET) as { userId: string };
      
      const session = await prisma.session.findFirst({
        where: {
          token,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
        include: { user: true },
      });

      if (!session || session.userId !== decoded.userId) {
        return null;
      }

      return this.sanitizeUser(session.user);
    } catch (error) {
      return null;
    }
  }

  // 获取当前用户
  static async getCurrentUser(userId: string): Promise<User | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    return user ? this.sanitizeUser(user) : null;
  }

  // 更新用户资料
  static async updateProfile(userId: string, data: Partial<User>): Promise<User> {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone,
        avatar: data.avatar,
      },
    });

    return this.sanitizeUser(user);
  }

  // 修改密码
  static async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new Error('User not found');
    }

    // 验证当前密码
    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);

    if (!isCurrentPasswordValid) {
      throw new Error('Current password is incorrect');
    }

    // 加密新密码
    const hashedNewPassword = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

    // 更新密码
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedNewPassword },
    });

    // 使所有现有会话失效
    await prisma.session.updateMany({
      where: { userId },
      data: { isActive: false },
    });
  }

  // 生成JWT令牌
  private static generateToken(userId: string): string {
    return jwt.sign({ userId }, this.JWT_SECRET, {
      expiresIn: this.JWT_EXPIRES_IN,
    });
  }

  // 生成刷新令牌
  private static generateRefreshToken(userId: string): string {
    return jwt.sign({ userId }, this.JWT_SECRET, {
      expiresIn: '30d',
    });
  }

  // 清理用户敏感信息
  private static sanitizeUser(user: User): User {
    const { password, ...sanitizedUser } = user as any;
    return sanitizedUser;
  }

  // 清理过期会话
  static async cleanupExpiredSessions(): Promise<void> {
    await prisma.session.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { isActive: false },
        ],
      },
    });
  }
}