import { prisma } from './prisma';
import { SecurityService } from './security';

interface SecurityLog {
  id: string;
  type: 'AUTH_ATTEMPT' | 'RATE_LIMIT' | 'VALIDATION_ERROR' | 'SUSPICIOUS_ACTIVITY' | 'PAYMENT_SECURITY';
  level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  ip: string;
  userAgent?: string;
  userId?: string;
  details?: any;
  createdAt: Date;
}

export class SecurityMonitoringService {
  private static instance: SecurityMonitoringService;
  private securityLogs: SecurityLog[] = [];
  private readonly MAX_LOGS = 10000; // 内存中保留的最大日志数

  private constructor() {}

  public static getInstance(): SecurityMonitoringService {
    if (!SecurityMonitoringService.instance) {
      SecurityMonitoringService.instance = new SecurityMonitoringService();
    }
    return SecurityMonitoringService.instance;
  }

  // 记录安全事件
  public logSecurityEvent(
    type: SecurityLog['type'],
    level: SecurityLog['level'],
    message: string,
    ip: string,
    userAgent?: string,
    userId?: string,
    details?: any
  ): void {
    const log: SecurityLog = {
      id: `sec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      level,
      message,
      ip,
      userAgent,
      userId,
      details,
      createdAt: new Date(),
    };

    // 添加到内存日志
    this.securityLogs.push(log);

    // 限制日志数量
    if (this.securityLogs.length > this.MAX_LOGS) {
      this.securityLogs = this.securityLogs.slice(-this.MAX_LOGS);
    }

    // 高优先级事件立即记录到控制台
    if (level === 'HIGH' || level === 'CRITICAL') {
      console.error('🚨 SECURITY ALERT:', log);
    }

    // 可以扩展到发送到外部安全监控服务
    this.handleHighPriorityEvents(log);
  }

  // 处理高优先级安全事件
  private handleHighPriorityEvents(log: SecurityLog): void {
    if (log.level === 'CRITICAL') {
      // 发送紧急通知（可以集成邮件、Slack等）
      this.sendAlert(log);
    }
  }

  // 发送安全警报
  private async sendAlert(log: SecurityLog): Promise<void> {
    // 这里可以集成各种通知渠道
    // 例如：邮件、Slack、短信等
    
    console.log('📧 SECURITY ALERT SENT:', {
      type: log.type,
      message: log.message,
      ip: log.ip,
      timestamp: log.createdAt,
    });
  }

  // 获取安全日志
  public getSecurityLogs(
    page = 1,
    limit = 50,
    filters?: {
      type?: SecurityLog['type'];
      level?: SecurityLog['level'];
      startDate?: Date;
      endDate?: Date;
      ip?: string;
    }
  ): {
    logs: SecurityLog[];
    total: number;
    page: number;
    limit: number;
  } {
    let filteredLogs = [...this.securityLogs];

    // 应用过滤器
    if (filters) {
      if (filters.type) {
        filteredLogs = filteredLogs.filter(log => log.type === filters.type);
      }
      if (filters.level) {
        filteredLogs = filteredLogs.filter(log => log.level === filters.level);
      }
      if (filters.startDate) {
        filteredLogs = filteredLogs.filter(log => log.createdAt >= filters.startDate!);
      }
      if (filters.endDate) {
        filteredLogs = filteredLogs.filter(log => log.createdAt <= filters.endDate!);
      }
      if (filters.ip) {
        filteredLogs = filteredLogs.filter(log => log.ip === filters.ip);
      }
    }

    // 按时间倒序排序
    filteredLogs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const total = filteredLogs.length;
    const startIndex = (page - 1) * limit;
    const logs = filteredLogs.slice(startIndex, startIndex + limit);

    return { logs, total, page, limit };
  }

  // 获取安全统计
  public getSecurityStats(timeframe: 'hour' | 'day' | 'week' | 'month' = 'day'): {
    totalEvents: number;
    eventsByType: Record<SecurityLog['type'], number>;
    eventsByLevel: Record<SecurityLog['level'], number>;
    topIPs: Array<{ ip: string; count: number }>;
    recentCriticalEvents: SecurityLog[];
  } {
    const now = new Date();
    let startDate: Date;

    switch (timeframe) {
      case 'hour':
        startDate = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case 'day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
    }

    const recentLogs = this.securityLogs.filter(log => log.createdAt >= startDate);

    // 按类型统计
    const eventsByType: Record<SecurityLog['type'], number> = {
      AUTH_ATTEMPT: 0,
      RATE_LIMIT: 0,
      VALIDATION_ERROR: 0,
      SUSPICIOUS_ACTIVITY: 0,
      PAYMENT_SECURITY: 0,
    };

    // 按级别统计
    const eventsByLevel: Record<SecurityLog['level'], number> = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
      CRITICAL: 0,
    };

    // IP统计
    const ipCounts: Record<string, number> = {};

    recentLogs.forEach(log => {
      eventsByType[log.type]++;
      eventsByLevel[log.level]++;
      ipCounts[log.ip] = (ipCounts[log.ip] || 0) + 1;
    });

    // 获取Top IPs
    const topIPs = Object.entries(ipCounts)
      .map(([ip, count]) => ({ ip, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // 获取最近的关键事件
    const recentCriticalEvents = recentLogs
      .filter(log => log.level === 'CRITICAL')
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5);

    return {
      totalEvents: recentLogs.length,
      eventsByType,
      eventsByLevel,
      topIPs,
      recentCriticalEvents,
    };
  }

  // 检测异常活动
  public detectAnomalies(): {
    suspiciousIPs: Array<{ ip: string; reasons: string[]; score: number }>;
    unusualActivity: Array<{ type: string; description: string; count: number }>;
  } {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const recentLogs = this.securityLogs.filter(log => log.createdAt >= oneHourAgo);

    const suspiciousIPs: Array<{ ip: string; reasons: string[]; score: number }> = [];
    const unusualActivity: Array<{ type: string; description: string; count: number }> = [];

    // 按IP分组分析
    const ipActivity: Record<string, SecurityLog[]> = {};
    recentLogs.forEach(log => {
      if (!ipActivity[log.ip]) {
        ipActivity[log.ip] = [];
      }
      ipActivity[log.ip].push(log);
    });

    // 检测可疑IP
    Object.entries(ipActivity).forEach(([ip, logs]) => {
      const reasons: string[] = [];
      let score = 0;

      // 大量失败认证尝试
      const authAttempts = logs.filter(log => log.type === 'AUTH_ATTEMPT').length;
      if (authAttempts > 10) {
        reasons.push(`High authentication attempts: ${authAttempts}`);
        score += 30;
      }

      // 大量速率限制触发
      const rateLimitHits = logs.filter(log => log.type === 'RATE_LIMIT').length;
      if (rateLimitHits > 5) {
        reasons.push(`Multiple rate limit hits: ${rateLimitHits}`);
        score += 20;
      }

      // 验证错误
      const validationErrors = logs.filter(log => log.type === 'VALIDATION_ERROR').length;
      if (validationErrors > 15) {
        reasons.push(`High validation errors: ${validationErrors}`);
        score += 15;
      }

      // 检测可疑的User-Agent
      const uniqueUserAgents = new Set(logs.map(log => log.userAgent)).size;
      if (uniqueUserAgents > 5) {
        reasons.push(`Multiple user agents: ${uniqueUserAgents}`);
        score += 10;
      }

      if (score > 20) {
        suspiciousIPs.push({ ip, reasons, score });
      }
    });

    // 检测异常活动模式
    const eventTypes = ['AUTH_ATTEMPT', 'RATE_LIMIT', 'VALIDATION_ERROR'] as const;
    eventTypes.forEach(type => {
      const count = recentLogs.filter(log => log.type === type).length;
      if (count > 100) {
        unusualActivity.push({
          type,
          description: `Unusually high ${type.toLowerCase()} activity`,
          count,
        });
      }
    });

    return { suspiciousIPs, unusualActivity };
  }

  // 自动清理旧日志
  public cleanupOldLogs(daysToKeep = 30): void {
    const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
    const beforeCount = this.securityLogs.length;
    
    this.securityLogs = this.securityLogs.filter(log => log.createdAt >= cutoffDate);
    
    const afterCount = this.securityLogs.length;
    console.log(`🧹 Cleaned up ${beforeCount - afterCount} old security logs`);
  }

  // 定期安全检查
  public async runSecurityCheck(): Promise<void> {
    console.log('🔍 Running security check...');
    
    const anomalies = this.detectAnomalies();
    
    // 报告可疑IP
    if (anomalies.suspiciousIPs.length > 0) {
      anomalies.suspiciousIPs.forEach(suspiciousIP => {
        this.logSecurityEvent(
          'SUSPICIOUS_ACTIVITY',
          'HIGH',
          `Suspicious activity detected from IP: ${suspiciousIP.reasons.join(', ')}`,
          suspiciousIP.ip,
          undefined,
          undefined,
          { reasons: suspiciousIP.reasons, score: suspiciousIP.score }
        );
      });
    }

    // 报告异常活动
    if (anomalies.unusualActivity.length > 0) {
      anomalies.unusualActivity.forEach(activity => {
        this.logSecurityEvent(
          'SUSPICIOUS_ACTIVITY',
          'MEDIUM',
          activity.description,
          'system',
          undefined,
          undefined,
          { type: activity.type, count: activity.count }
        );
      });
    }

    console.log('✅ Security check completed');
  }
}

// 导出单例实例
export const securityMonitor = SecurityMonitoringService.getInstance();

// 设置定期清理
setInterval(() => {
  securityMonitor.cleanupOldLogs();
}, 24 * 60 * 60 * 1000); // 每天清理一次

// 设置定期安全检查
setInterval(() => {
  securityMonitor.runSecurityCheck();
}, 60 * 60 * 1000); // 每小时检查一次