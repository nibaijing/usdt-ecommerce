import { NextRequest, NextResponse } from 'next/server';
import { ProductService } from '@/lib/product';
import { ApiResponse } from '@/types';

export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const product = await ProductService.getProductBySlug(params.slug);

    if (!product) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { product },
    });
  } catch (error) {
    console.error('Get product by slug error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get product' 
      },
      { status: 500 }
    );
  }
}