import { NextRequest, NextResponse } from 'next/server';
import { CartService } from '@/lib/cart';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not authenticated' },
        { status: 401 }
      );
    }

    const cart = await CartService.getCart(userId);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { cart },
    });
  } catch (error) {
    console.error('Get cart error:', error);
    
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to get cart' 
      },
      { status: 500 }
    );
  }
}