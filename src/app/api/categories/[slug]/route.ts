import { NextRequest, NextResponse } from 'next/server';
import { CategoryService } from '@/lib/category';
import { ApiResponse } from '@/types';

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const page = Number(searchParams.get('page')) || 1;
    const limit = Number(searchParams.get('limit')) || 20;

    const category = await CategoryService.getCategoryWithProducts(params.slug, page, limit);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { category },
    });
  } catch (error) {
    console.error('Get category by slug error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get category' 
      },
      { status: 500 }
    );
  }
}