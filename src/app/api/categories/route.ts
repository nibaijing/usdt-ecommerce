import { NextRequest, NextResponse } from 'next/server';
import { CategoryService } from '@/lib/category';
import { ApiResponse } from '@/types';

export async function GET() {
  try {
    const categories = await CategoryService.getCategories();

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { categories },
    });
  } catch (error) {
    console.error('Get categories error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get categories' 
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // 检查管理员权限
    const userRole = request.headers.get('x-user-role');
    if (userRole !== 'ADMIN') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const category = await CategoryService.createCategory(body);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { category },
    });
  } catch (error) {
    console.error('Create category error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create category' 
      },
      { status: 400 }
    );
  }
}