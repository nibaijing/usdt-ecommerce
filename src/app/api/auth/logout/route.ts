import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    // 从cookie中获取token
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Authentication token not found' },
        { status: 401 }
      );
    }

    // 用户登出
    await AuthService.logout(token);

    // 清除cookie
    const response = NextResponse.json<ApiResponse>({
      success: true,
      message: 'Logged out successfully',
    });

    response.cookies.delete('auth-token');
    response.cookies.delete('refresh-token');

    return response;
  } catch (error) {
    console.error('Logout error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Logout failed' 
      },
      { status: 500 }
    );
  }
}