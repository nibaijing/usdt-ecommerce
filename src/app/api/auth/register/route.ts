import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';
import { ApiResponse, RegisterData } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: RegisterData = await request.json();
    const { email, username, password, firstName, lastName, phone } = body;

    // 验证必填字段
    if (!email || !username || !password) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Email, username, and password are required' },
        { status: 400 }
      );
    }

    // 验证邮箱格式
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // 验证用户名格式（只允许字母、数字、下划线，3-20个字符）
    const usernameRegex = /^[a-zA-Z0-9_]{3,20}$/;
    if (!usernameRegex.test(username)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Username must be 3-20 characters long and contain only letters, numbers, and underscores' },
        { status: 400 }
      );
    }

    // 验证密码强度（至少8个字符，包含大小写字母和数字）
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number' },
        { status: 400 }
      );
    }

    // 验证手机号格式（如果提供）
    if (phone) {
      const phoneRegex = /^\+?[1-9]\d{1,14}$/;
      if (!phoneRegex.test(phone)) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Invalid phone number format' },
          { status: 400 }
        );
      }
    }

    // 用户注册
    const authResponse = await AuthService.register({
      email,
      username,
      password,
      firstName,
      lastName,
      phone,
    });

    // 设置HTTP-only cookie
    const response = NextResponse.json<ApiResponse>({
      success: true,
      data: {
        user: authResponse.user,
        expiresAt: authResponse.expiresAt,
      },
    });

    response.cookies.set('auth-token', authResponse.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7天
    });

    response.cookies.set('refresh-token', authResponse.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60, // 30天
    });

    return response;
  } catch (error) {
    console.error('Registration error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Registration failed' 
      },
      { status: 400 }
    );
  }
}