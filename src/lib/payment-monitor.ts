import { USDTPaymentService } from './usdt-payment';
import { Payment, PaymentStatus } from '@/types';

export class PaymentMonitorService {
  private static instance: PaymentMonitorService;
  private isRunning = false;
  private interval: NodeJS.Timeout | null = null;
  private readonly CHECK_INTERVAL_SECONDS = Number(process.env.PAYMENT_CHECK_INTERVAL_SECONDS || 30);

  private constructor() {}

  public static getInstance(): PaymentMonitorService {
    if (!PaymentMonitorService.instance) {
      PaymentMonitorService.instance = new PaymentMonitorService();
    }
    return PaymentMonitorService.instance;
  }

  // 启动支付监控
  public start(): void {
    if (this.isRunning) {
      console.log('Payment monitor is already running');
      return;
    }

    console.log('Starting payment monitor...');
    this.isRunning = true;

    // 立即执行一次检查
    this.checkPayments();

    // 设置定时检查
    this.interval = setInterval(() => {
      this.checkPayments();
    }, this.CHECK_INTERVAL_SECONDS * 1000);
  }

  // 停止支付监控
  public stop(): void {
    if (!this.isRunning) {
      console.log('Payment monitor is not running');
      return;
    }

    console.log('Stopping payment monitor...');
    this.isRunning = false;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  // 检查所有待处理的支付
  private async checkPayments(): Promise<void> {
    try {
      console.log('Checking pending payments...');
      
      const updatedPayments = await USDTPaymentService.checkPendingPayments();
      
      let confirmedCount = 0;
      let processingCount = 0;
      let failedCount = 0;

      for (const payment of updatedPayments) {
        if (payment.status === PaymentStatus.CONFIRMED) {
          confirmedCount++;
          // 自动确认支付并更新订单状态
          try {
            await USDTPaymentService.confirmPayment(payment.id);
            console.log(`✅ Payment ${payment.id} confirmed and processed`);
          } catch (error) {
            console.error(`❌ Failed to process confirmed payment ${payment.id}:`, error);
            failedCount++;
          }
        } else if (payment.status === PaymentStatus.PROCESSING) {
          processingCount++;
          console.log(`⏳ Payment ${payment.id} is processing (${payment.confirmations}/${process.env.MIN_CONFIRMATIONS} confirmations)`);
        } else if (payment.status === PaymentStatus.TIMEOUT) {
          console.log(`⏰ Payment ${payment.id} timed out`);
        }
      }

      if (confirmedCount > 0 || processingCount > 0) {
        console.log(`Payment check completed: ${confirmedCount} confirmed, ${processingCount} processing, ${failedCount} failed`);
      }
    } catch (error) {
      console.error('Error in payment monitor:', error);
    }
  }

  // 获取监控状态
  public getStatus(): { isRunning: boolean; checkInterval: number } {
    return {
      isRunning: this.isRunning,
      checkInterval: this.CHECK_INTERVAL_SECONDS,
    };
  }

  // 手动触发支付检查
  public async manualCheck(): Promise<{
    total: number;
    confirmed: number;
    processing: number;
    timeout: number;
    failed: number;
  }> {
    try {
      const updatedPayments = await USDTPaymentService.checkPendingPayments();
      
      const result = {
        total: updatedPayments.length,
        confirmed: 0,
        processing: 0,
        timeout: 0,
        failed: 0,
      };

      for (const payment of updatedPayments) {
        switch (payment.status) {
          case PaymentStatus.CONFIRMED:
            result.confirmed++;
            try {
              await USDTPaymentService.confirmPayment(payment.id);
            } catch (error) {
              result.failed++;
            }
            break;
          case PaymentStatus.PROCESSING:
            result.processing++;
            break;
          case PaymentStatus.TIMEOUT:
            result.timeout++;
            break;
          default:
            break;
        }
      }

      return result;
    } catch (error) {
      console.error('Manual payment check failed:', error);
      throw error;
    }
  }

  // 获取支付统计信息
  public async getPaymentStats(): Promise<{
    total: number;
    pending: number;
    processing: number;
    confirmed: number;
    completed: number;
    failed: number;
    timeout: number;
    totalAmount: number;
  }> {
    const { prisma } = await import('./prisma');

    const [total, pending, processing, confirmed, completed, failed, timeout] = await Promise.all([
      prisma.payment.count(),
      prisma.payment.count({ where: { status: PaymentStatus.PENDING } }),
      prisma.payment.count({ where: { status: PaymentStatus.PROCESSING } }),
      prisma.payment.count({ where: { status: PaymentStatus.CONFIRMED } }),
      prisma.payment.count({ where: { status: PaymentStatus.COMPLETED } }),
      prisma.payment.count({ where: { status: PaymentStatus.FAILED } }),
      prisma.payment.count({ where: { status: PaymentStatus.TIMEOUT } }),
    ]);

    const totalAmountResult = await prisma.payment.aggregate({
      where: { status: PaymentStatus.COMPLETED },
      _sum: { amount: true },
    });

    return {
      total,
      pending,
      processing,
      confirmed,
      completed,
      failed,
      timeout,
      totalAmount: Number(totalAmountResult._sum.amount || 0),
    };
  }
}

// 导出单例实例
export const paymentMonitor = PaymentMonitorService.getInstance();