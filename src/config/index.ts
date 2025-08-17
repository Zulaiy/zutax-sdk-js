import * as dotenv from 'dotenv';
import * as path from 'path';
import { DEFAULT_CONFIG } from './constants.js';

dotenv.config();

export interface BusinessContext {
  businessId?: string;
  serviceId?: string;
  businessName?: string;
  defaultSupplier?: any;
  paymentBaseUrl?: string;
  logoUrl?: string;
  customFields?: Record<string, any>;
  qrCustomization?: QRCustomization;
}

export interface QRCustomization {
  template?: 'minimal' | 'detailed' | 'payment' | 'verification';
  includeBusinessLogo?: boolean;
  includeBranding?: boolean;
  customContent?: Record<string, any>;
  size?: number;
  format?: 'png' | 'svg';
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
}

export interface RuntimeConfig {
  businessContext?: BusinessContext;
  qrCustomization?: QRCustomization;
  appSettings?: Record<string, any>;
}

export interface FIRSConfig {
  // Core API configuration
  apiKey: string;
  apiSecret: string;
  baseUrl: string;
  environment: 'sandbox' | 'production';
  cacheTTL: number;
  certPath?: string;
  privateKeyPath?: string;
  outputDir: string;
  timeout: number;
  maxRetries: number;
  retryDelay: number;
  
  // Runtime configuration for flexibility
  runtime?: RuntimeConfig;
}

class ConfigManager {
  private static instance: ConfigManager;
  private config: FIRSConfig;

  private constructor() {
    this.config = this.loadConfig();
  }

  static getInstance(): ConfigManager {
    if (!ConfigManager.instance) {
      ConfigManager.instance = new ConfigManager();
    }
    return ConfigManager.instance;
  }

  private loadConfig(): FIRSConfig {
    const config: FIRSConfig = {
      apiKey: process.env.FIRS_API_KEY || '',
      apiSecret: process.env.FIRS_API_SECRET || '',
      baseUrl: process.env.FIRS_BASE_URL || 'https://api-sandbox.firs.gov.ng',
      environment: (process.env.FIRS_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
      cacheTTL: parseInt(process.env.CACHE_TTL || String(DEFAULT_CONFIG.CACHE_TTL)),
      outputDir: process.env.OUTPUT_DIR || './test-output',
      timeout: DEFAULT_CONFIG.API_TIMEOUT,
      maxRetries: DEFAULT_CONFIG.MAX_RETRIES,
      retryDelay: DEFAULT_CONFIG.RETRY_DELAY,
      
      // Initialize runtime config with defaults from env
      runtime: {
        businessContext: ((): BusinessContext => {
          const context: BusinessContext = {};
          if (process.env.FIRS_BUSINESS_ID) context.businessId = process.env.FIRS_BUSINESS_ID;
          if (process.env.FIRS_SERVICE_ID) context.serviceId = process.env.FIRS_SERVICE_ID;
          if (process.env.BUSINESS_NAME) context.businessName = process.env.BUSINESS_NAME;
          if (process.env.PAYMENT_BASE_URL) context.paymentBaseUrl = process.env.PAYMENT_BASE_URL;
          return context;
        })(),
        qrCustomization: {
          template: (process.env.QR_TEMPLATE as any) || 'detailed',
          size: parseInt(process.env.QR_SIZE || '256'),
          format: (process.env.QR_FORMAT as any) || 'png'
        }
      }
    };

    if (process.env.CERT_PATH) {
      config.certPath = process.env.CERT_PATH;
    }
    if (process.env.PRIVATE_KEY_PATH) {
      config.privateKeyPath = process.env.PRIVATE_KEY_PATH;
    }

    this.validateConfig(config);
    return config;
  }

  private validateConfig(config: FIRSConfig): void {
    const errors: string[] = [];

    if (!config.apiKey) {
      errors.push('FIRS_API_KEY is required');
    }
    if (!config.apiSecret) {
      errors.push('FIRS_API_SECRET is required');
    }
    if (!config.baseUrl) {
      errors.push('FIRS_BASE_URL is required');
    }

    if (errors.length > 0) {
      console.warn('Configuration warnings:', errors.join(', '));
    }
  }

  getConfig(): FIRSConfig {
    return { ...this.config };
  }

  updateConfig(updates: Partial<FIRSConfig>): void {
    this.config = { ...this.config, ...updates };
    this.validateConfig(this.config);
  }

  isProduction(): boolean {
    return this.config.environment === 'production';
  }

  getApiUrl(endpoint: string): string {
    return `${this.config.baseUrl}${endpoint}`;
  }

  // Runtime configuration methods
  setBusinessContext(context: Partial<BusinessContext>): void {
    if (!this.config.runtime) {
      this.config.runtime = {};
    }
    this.config.runtime.businessContext = {
      ...this.config.runtime.businessContext,
      ...context
    };
  }

  getBusinessContext(): BusinessContext {
    return this.config.runtime?.businessContext || {};
  }

  setQRCustomization(customization: Partial<QRCustomization>): void {
    if (!this.config.runtime) {
      this.config.runtime = {};
    }
    this.config.runtime.qrCustomization = {
      ...this.config.runtime.qrCustomization,
      ...customization
    };
  }

  getQRCustomization(): QRCustomization {
    return this.config.runtime?.qrCustomization || {};
  }

  setAppSettings(settings: Record<string, any>): void {
    if (!this.config.runtime) {
      this.config.runtime = {};
    }
    this.config.runtime.appSettings = {
      ...this.config.runtime.appSettings,
      ...settings
    };
  }

  getAppSettings(): Record<string, any> {
    return this.config.runtime?.appSettings || {};
  }

  // Helper methods for common runtime values
  getBusinessId(fallback?: string): string {
    return this.getBusinessContext().businessId || fallback || '';
  }

  getServiceId(fallback?: string): string {
    return this.getBusinessContext().serviceId || fallback || '';
  }

  getBusinessName(fallback?: string): string {
    return this.getBusinessContext().businessName || fallback || '';
  }

  getPaymentBaseUrl(fallback?: string): string {
    return this.getBusinessContext().paymentBaseUrl || fallback || '';
  }
}

export const config = ConfigManager.getInstance();
export default config;