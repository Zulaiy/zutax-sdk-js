import QRCode from 'qrcode';
import { Invoice } from '../models/invoice.js';
import { FIRSSigner } from './firs-signing.js';
import { config, QRCustomization } from '../config/index.js';
import { getTotalAmount, getSupplier, getCustomer } from '../utils/compatibility.js';
import * as fs from 'fs';
import * as path from 'path';

export interface FIRSQRCodeOptions {
  size?: number;
  margin?: number;
  errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
  customization?: QRCustomization;
  businessInfo?: {
    name?: string;
    paymentUrl?: string;
    logoUrl?: string;
    contactInfo?: string;
  };
  customContent?: Record<string, any>;
}

export class FIRSQRCodeGenerator {
  private static readonly DEFAULT_OPTIONS: FIRSQRCodeOptions = {
    size: 256,
    margin: 2,
    errorCorrectionLevel: 'M'
  };

  /**
   * Generates QR content based on template and custom data
   */
  private static generateQRContent(
    invoice: Invoice,
    irn: string,
    options?: FIRSQRCodeOptions
  ): Record<string, any> {
    const customization = options?.customization || config.getQRCustomization();
    const template = customization.template || 'detailed';
    const businessContext = config.getBusinessContext();
    
    const totalAmount = getTotalAmount(invoice);
    
    const baseContent = {
      irn: irn,
      invoiceNumber: invoice.invoiceNumber,
      amount: totalAmount.toString(),
      currency: invoice.document_currency_code,
      date: invoice.issueDate.toISOString().split('T')[0]
    };

    switch (template) {
      case 'minimal':
        return {
          irn: irn,
          amount: totalAmount.toString()
        };
        
      case 'payment':
        return {
          ...baseContent,
          paymentUrl: options?.businessInfo?.paymentUrl || 
                     businessContext.paymentBaseUrl ? 
                     `${businessContext.paymentBaseUrl}/${invoice.invoiceNumber}` : undefined,
          businessName: options?.businessInfo?.name || businessContext.businessName
        };
        
      case 'verification':
        return {
          irn: irn,
          verificationUrl: `https://verify.firs.gov.ng/${irn}`,
          hash: irn.split('-').pop() // Simple hash for demo
        };
        
      default: // 'detailed'
        const supplier = getSupplier(invoice);
        const customer = getCustomer(invoice);
        
        return {
          ...baseContent,
          supplier: supplier?.name,
          customer: customer?.name,
          businessName: options?.businessInfo?.name || businessContext.businessName,
          customFields: {
            ...customization.customContent,
            ...options?.customContent,
            ...businessContext.customFields
          }
        };
    }
  }

  /**
   * Generates QR code for FIRS invoice according to specification
   * The QR code contains ONLY the Base64 encrypted data as per FIRS documentation
   */
  static async generateQRCode(
    invoice: Invoice,
    irn: string,
    options?: FIRSQRCodeOptions
  ): Promise<string> {
    const qrOptions = { ...this.DEFAULT_OPTIONS, ...options };
    
    // Sign the IRN to get encrypted data according to FIRS specification
    const signer = new FIRSSigner();
    const signingResult = signer.signIRN(irn);
    
    // QR code contains ONLY the Base64 encrypted data
    // This matches the FIRS specification exactly
    const qrData = signingResult.encryptedData;

    try {
      const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
        width: qrOptions.size,
        margin: qrOptions.margin,
        errorCorrectionLevel: qrOptions.errorCorrectionLevel
      });

      return qrCodeDataUrl;
    } catch (error) {
      throw new Error(`Failed to generate FIRS QR code: ${error}`);
    }
  }

  /**
   * Generates QR code and saves to file
   */
  static async generateQRCodeToFile(
    invoice: Invoice,
    irn: string,
    filePath: string,
    options?: FIRSQRCodeOptions
  ): Promise<void> {
    // Sign the IRN to get encrypted data
    const signer = new FIRSSigner();
    const signingResult = signer.signIRN(irn);
    
    // The QR code contains the base64 encrypted data
    const qrData = signingResult.encryptedData;
    
    const qrOptions = { ...this.DEFAULT_OPTIONS, ...options };

    try {
      // Ensure directory exists
      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      await QRCode.toFile(filePath, qrData, {
        width: qrOptions.size,
        margin: qrOptions.margin,
        errorCorrectionLevel: qrOptions.errorCorrectionLevel
      });
    } catch (error) {
      throw new Error(`Failed to save FIRS QR code to file: ${error}`);
    }
  }

  /**
   * Generates QR code as Buffer (PNG format)
   */
  static async generateQRCodeBuffer(
    invoice: Invoice,
    irn: string,
    options?: FIRSQRCodeOptions
  ): Promise<Buffer> {
    // Sign the IRN to get encrypted data
    const signer = new FIRSSigner();
    const signingResult = signer.signIRN(irn);
    
    // The QR code contains the base64 encrypted data
    const qrData = signingResult.encryptedData;
    
    const qrOptions = { ...this.DEFAULT_OPTIONS, ...options };

    try {
      const buffer = await QRCode.toBuffer(qrData, {
        width: qrOptions.size,
        margin: qrOptions.margin,
        errorCorrectionLevel: qrOptions.errorCorrectionLevel
      });

      return buffer;
    } catch (error) {
      throw new Error(`Failed to generate FIRS QR code buffer: ${error}`);
    }
  }

  /**
   * Generates QR code as SVG string
   */
  static async generateQRCodeSVG(
    invoice: Invoice,
    irn: string,
    options?: FIRSQRCodeOptions
  ): Promise<string> {
    // Sign the IRN to get encrypted data
    const signer = new FIRSSigner();
    const signingResult = signer.signIRN(irn);
    
    // The QR code contains the base64 encrypted data
    const qrData = signingResult.encryptedData;
    
    const qrOptions = { ...this.DEFAULT_OPTIONS, ...options };

    try {
      const svg = await QRCode.toString(qrData, {
        type: 'svg',
        width: qrOptions.size,
        margin: qrOptions.margin,
        errorCorrectionLevel: qrOptions.errorCorrectionLevel
      });

      return svg;
    } catch (error) {
      throw new Error(`Failed to generate FIRS QR code SVG: ${error}`);
    }
  }

  /**
   * Gets signing result for an IRN (useful for debugging)
   */
  static getSigningResult(irn: string): {
    encryptedData: string;
    timestamp: number;
    irnWithTimestamp: string;
  } {
    const signer = new FIRSSigner();
    return signer.signIRN(irn);
  }

  /**
   * Demonstrates the complete FIRS QR code generation workflow
   * According to FIRS specification step by step
   */
  static demonstrateFIRSWorkflow(irn: string): {
    step1_baseIRN: string;
    step2_timestamp: number;
    step3_irnWithTimestamp: string;
    step4_payload: {
      irn: string;
      certificate: string;
    };
    step5_payloadJSON: string;
    step6_encryptedBase64: string;
    step7_qrCodeReady: boolean;
    specification: string;
  } {
    const signer = new FIRSSigner();
    const result = signer.demonstrateSigningFlow(irn);
    
    return {
      step1_baseIRN: result.baseIRN,
      step2_timestamp: result.timestamp,
      step3_irnWithTimestamp: result.irnWithTimestamp,
      step4_payload: result.payload,
      step5_payloadJSON: result.payloadJson,
      step6_encryptedBase64: result.encryptedData,
      step7_qrCodeReady: result.qrCodeReady,
      specification: "QR code contains only the Base64 encrypted data from step 6"
    };
  }
}
