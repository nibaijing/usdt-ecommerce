import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    // 从cookie中获取refresh token
    const refreshToken = request.cookies.get('refresh-token')?.value;

    if (!refreshToken) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Refresh token not found' },
        { status: 401 }
      );
    }

    // 刷新令牌
    const authResponse = await AuthService.refreshToken(refreshToken);

    // 设置新的HTTP-only cookie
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
    console.error('Token refresh error:', error);
    
    // 清除无效的cookie
    const response = NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Token refresh failed' 
      },
      { status: 401 }
    );

    response.cookies.delete('auth-token');
    response.cookies.delete('refresh-token');

    return response;
  }
}