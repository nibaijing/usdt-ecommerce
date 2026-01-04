import { NextRequest, NextResponse } from 'next/server';
import { CartService } from '@/lib/cart';
import { ApiResponse } from '@/types';

export async function PUT(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { productId, quantity } = body;

    if (!productId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Product ID is required' },
        { status: 400 }
      );
    }

    if (quantity === undefined || !Number.isInteger(quantity)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Quantity must be an integer' },
        { status: 400 }
      );
    }

    const cart = await CartService.updateCartItem(userId, productId, quantity);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { cart },
    });
  } catch (error) {
    console.error('Update cart error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update cart' 
      },
      { status: 400 }
    );
  }
}