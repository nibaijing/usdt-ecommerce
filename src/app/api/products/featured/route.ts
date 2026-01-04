import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/lib/product';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit')) || 8;

    const products = await ProductService.getFeaturedProducts(limit);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { products },
    });
  } catch (error) {
    console.error('Get featured products error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get featured products' 
      },
      { status: 500 }
    );
  }
}