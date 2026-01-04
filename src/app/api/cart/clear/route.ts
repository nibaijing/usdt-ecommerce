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

    await CartService.clearCart(userId);

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Cart cleared successfully',
    });
  } catch (error) {
    console.error('Clear cart error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to clear cart' 
      },
      { status: 500 }
    );
  }
}