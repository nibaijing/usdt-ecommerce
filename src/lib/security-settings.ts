import { prisma } from './prisma';

export interface SecuritySettings {
  // 认证设置
  jwtExpiration: number;
  maxLoginAttempts: number;
  lockoutDuration: number;
  passwordMinLength: number;
  passwordRequireUppercase: boolean;
  passwordRequireLowercase: boolean;
  passwordRequireNumbers: boolean;
  passwordRequireSpecialChars: boolean;

  // 速率限制设置
  rateLimitWindowMs: number;
  rateLimitMaxRequests: number;
  authRateLimitMax: number;
  paymentRateLimitMax: number;
  searchRateLimitMax: number;

  // 支付安全设置
  paymentTimeoutMinutes: number;
  maxPaymentAmount: number;
  minConfirmations: number;
  allowedPaymentMethods: string[];

  // 监控设置
  securityLogRetentionDays: number;
  anomalyDetectionEnabled: boolean;
  autoBlockSuspiciousIPs: boolean;
  alertEmails: string[];

  // CORS设置
  allowedOrigins: string[];
  allowedMethods: string[];
  allowedHeaders: string[];

  // 其他安全设置
  enableCSP: boolean;
  enableHSTS: boolean;
  sessionTimeoutMinutes: number;
  maxConcurrentSessions: number;
}

export class SecuritySettingsService {
  private static readonly DEFAULT_SETTINGS: SecuritySettings = {
    // 认证设置
    jwtExpiration: 7 * 24 * 60 * 60 * 1000, // 7天
    maxLoginAttempts: 5,
    lockoutDuration: 15 * 60 * 1000, // 15分钟
    passwordMinLength: 8,
    passwordRequireUppercase: true,
    passwordRequireLowercase: true,
    passwordRequireNumbers: true,
    passwordRequireSpecialChars: false,

    // 速率限制设置
    rateLimitWindowMs: 15 * 60 * 1000, // 15分钟
    rateLimitMaxRequests: 100,
    authRateLimitMax: 10,
    paymentRateLimitMax: 5,
    searchRateLimitMax: 30,

    // 支付安全设置
    paymentTimeoutMinutes: 30,
    maxPaymentAmount: 100000,
    minConfirmations: 2,
    allowedPaymentMethods: ['USDT_ERC20', 'USDT_TRC20'],

    // 监控设置
    securityLogRetentionDays: 30,
    anomalyDetectionEnabled: true,
    autoBlockSuspiciousIPs: false,
    alertEmails: [],

    // CORS设置
    allowedOrigins: ['http://localhost:3000'],
    allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Requested-With',
      'X-User-ID',
      'X-User-Role',
    ],

    // 其他安全设置
    enableCSP: true,
    enableHSTS: true,
    sessionTimeoutMinutes: 30,
    maxConcurrentSessions: 3,
  };

  // 获取安全设置
  static async getSettings(): Promise<SecuritySettings> {
    try {
      const settings = await prisma.setting.findMany({
        where: {
          key: { startsWith: 'security_' },
        },
      });

      const result: Partial<SecuritySettings> = {};

      settings.forEach((setting) => {
        const key = setting.key.replace('security_', '');
        if (setting.type === 'json') {
          try {
            result[key as keyof SecuritySettings] = JSON.parse(setting.value);
          } catch (error) {
            console.error(`Failed to parse setting ${key}:`, error);
          }
        } else if (setting.type === 'number') {
          result[key as keyof SecuritySettings] = Number(setting.value);
        } else if (setting.type === 'boolean') {
          result[key as keyof SecuritySettings] = setting.value === 'true';
        } else {
          result[key as keyof SecuritySettings] = setting.value;
        }
      });

      // 合并默认设置
      return { ...this.DEFAULT_SETTINGS, ...result } as SecuritySettings;
    } catch (error) {
      console.error('Failed to get security settings:', error);
      return this.DEFAULT_SETTINGS;
    }
  }

  // 更新安全设置
  static async updateSettings(settings: Partial<SecuritySettings>): Promise<void> {
    const operations = Object.entries(settings).map(([key, value]) => {
      let settingValue: string;
      let settingType: string;

      if (typeof value === 'object' && Array.isArray(value)) {
        settingValue = JSON.stringify(value);
        settingType = 'json';
      } else if (typeof value === 'object') {
        settingValue = JSON.stringify(value);
        settingType = 'json';
      } else if (typeof value === 'boolean') {
        settingValue = String(value);
        settingType = 'boolean';
      } else if (typeof value === 'number') {
        settingValue = String(value);
        settingType = 'number';
      } else {
        settingValue = String(value);
        settingType = 'string';
      }

      return prisma.setting.upsert({
        where: { key: `security_${key}` },
        update: { value: settingValue, type: settingType },
        create: {
          key: `security_${key}`,
          value: settingValue,
          type: settingType,
          description: `Security setting: ${key}`,
        },
      });
    });

    await Promise.all(operations);
  }

  // 重置为默认设置
  static async resetToDefaults(): Promise<void> {
    // 删除所有现有的安全设置
    await prisma.setting.deleteMany({
      where: {
        key: { startsWith: 'security_' },
      },
    });

    // 插入默认设置
    const operations = Object.entries(this.DEFAULT_SETTINGS).map(([key, value]) => {
      let settingValue: string;
      let settingType: string;

      if (typeof value === 'object' && Array.isArray(value)) {
        settingValue = JSON.stringify(value);
        settingType = 'json';
      } else if (typeof value === 'object') {
        settingValue = JSON.stringify(value);
        settingType = 'json';
      } else if (typeof value === 'boolean') {
        settingValue = String(value);
        settingType = 'boolean';
      } else if (typeof value === 'number') {
        settingValue = String(value);
        settingType = 'number';
      } else {
        settingValue = String(value);
        settingType = 'string';
      }

      return prisma.setting.create({
        data: {
          key: `security_${key}`,
          value: settingValue,
          type: settingType,
          description: `Security setting: ${key}`,
        },
      });
    });

    await Promise.all(operations);
  }

  // 验证设置
  static validateSettings(settings: Partial<SecuritySettings>): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    // 验证认证设置
    if (settings.jwtExpiration !== undefined && settings.jwtExpiration <= 0) {
      errors.push('JWT expiration must be positive');
    }

    if (settings.maxLoginAttempts !== undefined && settings.maxLoginAttempts <= 0) {
      errors.push('Max login attempts must be positive');
    }

    if (settings.lockoutDuration !== undefined && settings.lockoutDuration <= 0) {
      errors.push('Lockout duration must be positive');
    }

    if (settings.passwordMinLength !== undefined) {
      if (settings.passwordMinLength < 6) {
        errors.push('Password minimum length must be at least 6');
      }
      if (settings.passwordMinLength > 128) {
        errors.push('Password minimum length cannot exceed 128');
      }
    }

    // 验证速率限制设置
    if (settings.rateLimitWindowMs !== undefined && settings.rateLimitWindowMs <= 0) {
      errors.push('Rate limit window must be positive');
    }

    if (settings.rateLimitMaxRequests !== undefined && settings.rateLimitMaxRequests <= 0) {
      errors.push('Rate limit max requests must be positive');
    }

    // 验证支付设置
    if (settings.paymentTimeoutMinutes !== undefined && settings.paymentTimeoutMinutes <= 0) {
      errors.push('Payment timeout must be positive');
    }

    if (settings.maxPaymentAmount !== undefined && settings.maxPaymentAmount <= 0) {
      errors.push('Max payment amount must be positive');
    }

    if (settings.minConfirmations !== undefined && settings.minConfirmations < 0) {
      errors.push('Min confirmations cannot be negative');
    }

    // 验证监控设置
    if (settings.securityLogRetentionDays !== undefined && settings.securityLogRetentionDays <= 0) {
      errors.push('Security log retention days must be positive');
    }

    // 验证CORS设置
    if (settings.allowedOrigins !== undefined) {
      if (!Array.isArray(settings.allowedOrigins) || settings.allowedOrigins.length === 0) {
        errors.push('Allowed origins must be a non-empty array');
      }
    }

    // 验证会话设置
    if (settings.sessionTimeoutMinutes !== undefined && settings.sessionTimeoutMinutes <= 0) {
      errors.push('Session timeout must be positive');
    }

    if (settings.maxConcurrentSessions !== undefined && settings.maxConcurrentSessions <= 0) {
      errors.push('Max concurrent sessions must be positive');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  // 获取安全评分
  static async getSecurityScore(): Promise<{
    score: number;
    maxScore: number;
    categories: {
      authentication: number;
      rateLimiting: number;
      payment: number;
      monitoring: number;
      cors: number;
      sessions: number;
    };
    recommendations: string[];
  }> {
    const settings = await this.getSettings();
    
    let score = 0;
    const maxScore = 100;
    const categories = {
      authentication: 0,
      rateLimiting: 0,
      payment: 0,
      monitoring: 0,
      cors: 0,
      sessions: 0,
    };
    const recommendations: string[] = [];

    // 认证评分 (20分)
    if (settings.passwordMinLength >= 12) categories.authentication += 5;
    else if (settings.passwordMinLength >= 8) categories.authentication += 3;
    else { categories.authentication += 1; recommendations.push('Increase minimum password length to 12 characters'); }

    if (settings.passwordRequireUppercase && settings.passwordRequireLowercase && settings.passwordRequireNumbers) categories.authentication += 5;
    else { recommendations.push('Require uppercase, lowercase, and numbers in passwords'); }

    if (settings.maxLoginAttempts <= 3) categories.authentication += 5;
    else if (settings.maxLoginAttempts <= 5) categories.authentication += 3;
    else { categories.authentication += 1; recommendations.push('Reduce max login attempts to 3 or less'); }

    if (settings.lockoutDuration >= 30 * 60 * 1000) categories.authentication += 5;
    else { recommendations.push('Increase lockout duration to 30 minutes or more'); }

    // 速率限制评分 (15分)
    if (settings.rateLimitMaxRequests <= 50) categories.rateLimiting += 5;
    else if (settings.rateLimitMaxRequests <= 100) categories.rateLimiting += 3;
    else { categories.rateLimiting += 1; recommendations.push('Reduce general rate limit to 50 requests per window'); }

    if (settings.authRateLimitMax <= 5) categories.rateLimiting += 5;
    else { categories.rateLimiting += 2; recommendations.push('Reduce auth rate limit to 5 requests per window'); }

    if (settings.paymentRateLimitMax <= 3) categories.rateLimiting += 5;
    else { categories.rateLimiting += 2; recommendations.push('Reduce payment rate limit to 3 requests per window'); }

    // 支付安全评分 (20分)
    if (settings.minConfirmations >= 3) categories.payment += 8;
    else if (settings.minConfirmations >= 2) categories.payment += 5;
    else { categories.payment += 2; recommendations.push('Increase minimum confirmations to 3'); }

    if (settings.maxPaymentAmount <= 10000) categories.payment += 6;
    else if (settings.maxPaymentAmount <= 50000) categories.payment += 4;
    else { categories.payment += 2; recommendations.push('Reduce maximum payment amount'); }

    if (settings.paymentTimeoutMinutes <= 15) categories.payment += 6;
    else { categories.payment += 3; recommendations.push('Reduce payment timeout to 15 minutes'); }

    // 监控评分 (20分)
    if (settings.anomalyDetectionEnabled) categories.monitoring += 8;
    else { categories.monitoring += 0; recommendations.push('Enable anomaly detection'); }

    if (settings.securityLogRetentionDays >= 90) categories.monitoring += 6;
    else if (settings.securityLogRetentionDays >= 30) categories.monitoring += 4;
    else { categories.monitoring += 2; recommendations.push('Increase security log retention to 90 days'); }

    if (settings.alertEmails.length > 0) categories.monitoring += 6;
    else { categories.monitoring += 0; recommendations.push('Configure alert emails'); }

    // CORS安全评分 (15分)
    if (settings.allowedOrigins.length === 1 && !settings.allowedOrigins[0].includes('*')) categories.cors += 8;
    else if (settings.allowedOrigins.length <= 3) categories.cors += 5;
    else { categories.cors += 2; recommendations.push('Limit allowed origins to specific domains'); }

    if (settings.enableCSP) categories.cors += 7;
    else { categories.cors += 0; recommendations.push('Enable Content Security Policy'); }

    // 会话安全评分 (10分)
    if (settings.sessionTimeoutMinutes <= 30) categories.sessions += 5;
    else { categories.sessions += 2; recommendations.push('Reduce session timeout to 30 minutes'); }

    if (settings.maxConcurrentSessions <= 2) categories.sessions += 5;
    else { categories.sessions += 3; recommendations.push('Limit concurrent sessions to 2'); }

    score = Object.values(categories).reduce((sum, cat) => sum + cat, 0);

    return {
      score,
      maxScore,
      categories,
      recommendations,
    };
  }
}