import { NextRequest, NextResponse } from 'next/server';
import { securityMonitor } from '@/lib/security-monitoring';
import { adminApiMiddleware, secureHandler } from '@/lib/enhanced-middleware';

// 获取安全统计
export const GET = secureHandler(
  async (request: NextRequest) => {
    const { searchParams } = new URL(request.url);
    const timeframe = (searchParams.get('timeframe') as any) || 'day';

    const stats = securityMonitor.getSecurityStats(timeframe);
    const anomalies = securityMonitor.detectAnomalies();

    return NextResponse.json({
      success: true,
      data: {
        stats,
        anomalies,
      },
    });
  },
  {
    requireAdmin: true,
  }
);

// 手动运行安全检查
export async function POST(request: NextRequest) {
  return secureHandler(
    async (request: NextRequest) => {
      await securityMonitor.runSecurityCheck();

      return NextResponse.json({
        success: true,
        message: 'Security check completed',
      });
    },
    {
      requireAdmin: true,
    }
  )(request);
}