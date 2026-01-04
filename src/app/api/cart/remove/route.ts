import { NextRequest, NextResponse } from 'next/server';
import { CartService } from '@/lib/cart';
import { ApiResponse } from '@/types';

export async function DELETE(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Product ID is required' },
        { status: 400 }
      );
    }

    const cart = await CartService.removeFromCart(userId, productId);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { cart },
    });
  } catch (error) {
    console.error('Remove from cart error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to remove from cart' 
      },
      { status: 500 }
    );
  }
}