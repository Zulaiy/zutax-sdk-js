// Configuration
export { config } from './config/index.js';
export type { FIRSConfig } from './config/index.js';
export * from './config/constants.js';

// Models
export * from './models/invoice.js';
export * from './models/party.js';
export * from './models/lineItem.js';
// Input validation schemas
export {
  PartySchema,
  LineItemSchema,
  InvoiceInputSchema,
  validateInvoiceInput
} from './validation/input-schemas.js';

// Validation
export * from './validation/schemas.js';
export { InvoiceValidator } from './validation/validator.js';

// Builders
export { InvoiceBuilder } from './builders/InvoiceBuilder';
export { LineItemBuilder } from './builders/LineItemBuilder';

// Managers
export { HSNManager } from './managers/HSNManager';
export type { HSNCode } from './managers/HSNManager';
export { TaxManager } from './managers/TaxManager';
export type { TaxCalculation, TaxBreakdown } from './managers/TaxManager';

// Cryptography
export { IRNGenerator } from './crypto/irn';
export { FIRSSigner } from './crypto/firs-signing';
export type { FIRSSigningPayload, FIRSSigningResult } from './crypto/firs-signing';
export { FIRSQRCodeGenerator } from './crypto/firs-qrcode';
export type { FIRSQRCodeOptions } from './crypto/firs-qrcode';

// API
export { FIRSAPIClient, apiClient } from './api/client';
export type { APIResponse, APIError } from './api/client';
export { InvoiceAPI } from './api/invoice';
export type { FIRSValidationResponse, InvoiceSubmissionResult } from './api/invoice';
export { ResourceAPI } from './api/resources';
export type {
  VATExemption,
  ProductCode,
  ServiceCode,
  State,
  LGA,
  InvoiceType,
  TaxCategory
} from './api/resources';

// Cache
export { ResourceCache, resourceCache } from './cache/ResourceCache';
export type { CacheEntry } from './cache/ResourceCache';

// Processors
export { InvoiceProcessor } from './processors/InvoiceProcessor';

// Main Client Class
import { config, FIRSConfig, BusinessContext, QRCustomization, RuntimeConfig } from './config/index';
import { InvoiceProcessor } from './processors/InvoiceProcessor';
import { apiClient } from './api/client';
import { InvoiceAPI, InvoiceSubmissionResult } from './api/invoice';
import { ResourceAPI } from './api/resources';
import { Invoice } from './models/invoice';
import { InvoiceBuilder } from './builders/InvoiceBuilder';
import { LineItemBuilder } from './builders/LineItemBuilder';
import { IRNGenerator } from './crypto/irn';
import { FIRSQRCodeGenerator, FIRSQRCodeOptions } from './crypto/firs-qrcode';
import * as fs from 'fs';
import * as path from 'path';

export class FIRSClient {
  private config: FIRSConfig;

  constructor(configOverrides?: Partial<FIRSConfig> & {
    // Additional runtime configuration options
    businessContext?: BusinessContext;
    qrCustomization?: QRCustomization;
    appSettings?: Record<string, any>;
  }) {
    if (configOverrides) {
      // Set runtime config first
      if (configOverrides.businessContext) {
        config.setBusinessContext(configOverrides.businessContext);
        delete configOverrides.businessContext;
      }
      if (configOverrides.qrCustomization) {
        config.setQRCustomization(configOverrides.qrCustomization);
        delete configOverrides.qrCustomization;
      }
      if (configOverrides.appSettings) {
        config.setAppSettings(configOverrides.appSettings);
        delete configOverrides.appSettings;
      }
      
      // Update core config
      config.updateConfig(configOverrides);
    }
    this.config = config.getConfig();
    
    // Update API client credentials if provided
    if (configOverrides?.apiKey && configOverrides?.apiSecret) {
      apiClient.setAuthCredentials(configOverrides.apiKey, configOverrides.apiSecret);
    }
  }

  /**
   * Creates an invoice builder
   */
  createInvoiceBuilder(businessContext?: BusinessContext): InvoiceBuilder {
    const context = businessContext || config.getBusinessContext();
    return new InvoiceBuilder(context);
  }

  /**
   * Creates a line item builder
   */
  createLineItemBuilder(): LineItemBuilder {
    return new LineItemBuilder();
  }

  /**
   * Validates an invoice locally
   */
  validateInvoice(invoice: Invoice) {
    return InvoiceAPI.validateLocal(invoice);
  }

  /**
   * Submits an invoice to FIRS
   */
  async submitInvoice(invoice: Invoice): Promise<InvoiceSubmissionResult> {
    return await InvoiceAPI.submitInvoice(invoice);
  }

  /**
   * Generates IRN for an invoice
   */
  generateIRN(invoice: Invoice): string {
    return IRNGenerator.generateIRN(invoice);
  }

  /**
   * Generates QR code for an invoice (FIRS-compliant)
   */
  async generateQRCode(
    invoice: Invoice, 
    options?: {
      irn?: string;
      businessInfo?: {
        name?: string;
        paymentUrl?: string;
        logoUrl?: string;
        contactInfo?: string;
      };
      customContent?: Record<string, any>;
      qrOptions?: FIRSQRCodeOptions;
    }
  ): Promise<string> {
    const invoiceIRN = options?.irn || invoice.irn || this.generateIRN(invoice);
    
    const qrOptions: FIRSQRCodeOptions = {
      ...options?.qrOptions,
      ...(options?.businessInfo && { businessInfo: options.businessInfo }),
      ...(options?.customContent && { customContent: options.customContent }),
      customization: config.getQRCustomization()
    };
    
    return await FIRSQRCodeGenerator.generateQRCode(invoice, invoiceIRN, qrOptions);
  }

  /**
   * Generates QR code and saves to file (FIRS-compliant)
   */
  async generateQRCodeToFile(
    invoice: Invoice,
    outputPath?: string
  ): Promise<string> {
    const irn = invoice.irn || this.generateIRN(invoice);
    
    // Determine output path
    const filePath = outputPath || path.join(
      this.config.outputDir,
      `qr_${invoice.invoiceNumber}_${Date.now()}.png`
    );

    // Ensure output directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    await FIRSQRCodeGenerator.generateQRCodeToFile(invoice, irn, filePath);
    return filePath;
  }


  /**
   * Fetches VAT exemptions
   */
  async getVATExemptions() {
    return await ResourceAPI.getVATExemptions();
  }

  /**
   * Fetches product codes
   */
  async getProductCodes() {
    return await ResourceAPI.getProductCodes();
  }

  /**
   * Fetches service codes
   */
  async getServiceCodes() {
    return await ResourceAPI.getServiceCodes();
  }

  /**
   * Fetches states
   */
  async getStates() {
    return await ResourceAPI.getStates();
  }

  /**
   * Fetches LGAs
   */
  async getLGAs(stateCode?: string) {
    return await ResourceAPI.getLGAs(stateCode);
  }

  /**
   * Preloads all essential resources
   */
  async preloadResources() {
    return await ResourceAPI.preloadResources();
  }

  /**
   * Refreshes all cached resources
   */
  async refreshResources() {
    return await ResourceAPI.refreshAllResources();
  }

  /**
   * Gets invoice status by IRN
   */
  async getInvoiceStatus(irn: string) {
    return await InvoiceAPI.getInvoiceStatus(irn);
  }

  /**
   * Cancels an invoice
   */
  async cancelInvoice(irn: string, reason: string) {
    return await InvoiceAPI.cancelInvoice(irn, reason);
  }

  /**
   * Batch validates multiple invoices
   */
  async batchValidateInvoices(invoices: Invoice[]) {
    return await InvoiceAPI.batchValidate(invoices);
  }

  /**
   * Saves invoice to JSON file
   */
  async saveInvoiceToFile(invoice: Invoice, outputPath?: string): Promise<string> {
    const filePath = outputPath || path.join(
      this.config.outputDir,
      `invoice_${invoice.invoiceNumber}_${Date.now()}.json`
    );

    // Ensure output directory exists
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    // Convert Decimal objects to strings for JSON serialization
    const jsonInvoice = JSON.parse(JSON.stringify(invoice, (_key, value) => {
      if (value && value.constructor && value.constructor.name === 'Decimal') {
        return value.toString();
      }
      return value;
    }));

    fs.writeFileSync(filePath, JSON.stringify(jsonInvoice, null, 2));
    return filePath;
  }

  /**
   * Gets the current configuration
   */
  getConfig(): FIRSConfig {
    return this.config;
  }

  /**
   * Updates configuration
   */
  updateConfig(updates: Partial<FIRSConfig>): void {
    config.updateConfig(updates);
    this.config = config.getConfig();
    
    if (updates.apiKey && updates.apiSecret) {
      apiClient.setAuthCredentials(updates.apiKey, updates.apiSecret);
    }
  }

  /**
   * Sets business context for runtime configuration
   */
  setBusinessContext(context: BusinessContext): void {
    config.setBusinessContext(context);
  }

  /**
   * Gets current business context
   */
  getBusinessContext(): BusinessContext {
    return config.getBusinessContext();
  }

  /**
   * Sets QR customization options
   */
  setQRCustomization(customization: QRCustomization): void {
    config.setQRCustomization(customization);
  }

  /**
   * Gets current QR customization
   */
  getQRCustomization(): QRCustomization {
    return config.getQRCustomization();
  }

  /**
   * Sets application-specific settings
   */
  setAppSettings(settings: Record<string, any>): void {
    config.setAppSettings(settings);
  }

  /**
   * Gets application-specific settings
   */
  getAppSettings(): Record<string, any> {
    return config.getAppSettings();
  }

  /**
   * Helper method to set all runtime config at once
   */
  setRuntimeConfig(runtimeConfig: RuntimeConfig): void {
    if (runtimeConfig.businessContext) {
      this.setBusinessContext(runtimeConfig.businessContext);
    }
    if (runtimeConfig.qrCustomization) {
      this.setQRCustomization(runtimeConfig.qrCustomization);
    }
    if (runtimeConfig.appSettings) {
      this.setAppSettings(runtimeConfig.appSettings);
    }
  }

  /**
   * Validates invoice input data
   */
  static validateInvoiceInput(invoiceData: any): { valid: boolean; errors: any[] } {
    return InvoiceProcessor.validateInput(invoiceData);
  }
}

// Export default client instance
export default FIRSClient;