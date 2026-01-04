import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/lib/product';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Number(searchParams.get('limit')) || 10;
    const query = searchParams.get('q');

    if (!query) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Search query is required' },
        { status: 400 }
      );
    }

    const products = await ProductService.searchProducts(query, limit);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { products },
    });
  } catch (error) {
    console.error('Search products error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to search products' 
      },
      { status: 500 }
    );
  }
}