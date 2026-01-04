import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    // 从请求头中获取用户ID
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { currentPassword, newPassword } = body;

    // 验证输入
    if (!currentPassword || !newPassword) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Current password and new password are required' },
        { status: 400 }
      );
    }

    // 验证新密码强度
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'New password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number' },
        { status: 400 }
      );
    }

    // 修改密码
    await AuthService.changePassword(userId, currentPassword, newPassword);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    console.error('Change password error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to change password' 
      },
      { status: 400 }
    );
  }
}