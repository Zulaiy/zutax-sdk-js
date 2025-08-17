import crypto from 'crypto';
import { Invoice } from '../models/invoice.js';
import { getSupplier, getCustomer, getTotalAmount } from '../utils/compatibility.js';

export class IRNGenerator {
  private static readonly SERVICE_ID_LENGTH = 8;
  private static readonly DATE_FORMAT = 'YYYYMMDD';

  /**
   * Generates a unique Invoice Reference Number (IRN) according to FIRS specification
   * Format: {InvoiceNumber}-{ServiceID}-{DateStamp}
   * 
   * Components:
   * - Invoice Number: Identifier from taxpayer's accounting system (alphanumeric, no special chars)
   * - Service ID: FIRS-assigned unique identifier (8 characters, alphanumeric)
   * - Datestamp: Exact date of invoice issuance (YYYYMMDD format)
   */
  static generateIRN(invoice: Invoice): string {
    const invoiceNumber = this.sanitizeInvoiceNumber(invoice.invoiceNumber);
    const serviceId = process.env.FIRS_SERVICE_ID || this.generateServiceId();
    const dateStamp = this.formatDate(invoice.issueDate); // Use invoice issue date, not current date

    return `${invoiceNumber}-${serviceId}-${dateStamp}`;
  }

  /**
   * Generates IRN with timestamp for signing
   * Format: IRN.UnixTimestamp
   */
  static generateIRNWithTimestamp(irn: string): string {
    const timestamp = Math.floor(Date.now() / 1000);
    return `${irn}.${timestamp}`;
  }

  /**
   * Validates IRN format according to FIRS specification
   * Format: {InvoiceNumber}-{ServiceID}-{DateStamp}
   * - Invoice Number: Alphanumeric only (no special characters)
   * - Service ID: Exactly 8 alphanumeric characters
   * - Date Stamp: Exactly 8 digits (YYYYMMDD)
   */
  static validateIRN(irn: string): boolean {
    const irnPattern = /^[A-Z0-9]+-[A-Z0-9]{8}-\d{8}$/i;
    return irnPattern.test(irn);
  }

  /**
   * Extracts components from IRN
   */
  static parseIRN(irn: string): {
    invoiceNumber: string;
    serviceId: string;
    dateStamp: string;
    timestamp?: number;
  } | null {
    // Check if IRN has timestamp
    const parts = irn.split('.');
    const baseIrn = parts[0];
    const timestamp = parts[1] ? parseInt(parts[1]) : undefined;

    // Parse base IRN
    const irnParts = baseIrn.split('-');
    if (irnParts.length < 3) {
      return null;
    }

    const dateStamp = irnParts[irnParts.length - 1];
    const serviceId = irnParts[irnParts.length - 2];
    const invoiceNumber = irnParts.slice(0, -2).join('-');

    const result: {
      invoiceNumber: string;
      serviceId: string;
      dateStamp: string;
      timestamp?: number;
    } = {
      invoiceNumber,
      serviceId,
      dateStamp,
    };

    if (timestamp) {
      result.timestamp = timestamp;
    }

    return result;
  }

  /**
   * Generates a hash of the IRN for verification
   */
  static hashIRN(irn: string): string {
    return crypto
      .createHash('sha256')
      .update(irn)
      .digest('hex');
  }

  /**
   * Sanitizes invoice number for IRN generation
   */
  private static sanitizeInvoiceNumber(invoiceNumber: string): string {
    // FIRS specification: Alphanumeric only, no special characters allowed
    // Remove all non-alphanumeric characters as per FIRS specification
    return invoiceNumber.replace(/[^A-Z0-9]/gi, '').toUpperCase();
  }

  /**
   * Generates a unique service ID
   */
  private static generateServiceId(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let serviceId = '';
    
    for (let i = 0; i < this.SERVICE_ID_LENGTH; i++) {
      const randomIndex = Math.floor(Math.random() * chars.length);
      serviceId += chars[randomIndex];
    }
    
    return serviceId;
  }

  /**
   * Formats date as YYYYMMDD
   */
  private static formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}${month}${day}`;
  }

  /**
   * Generates a deterministic IRN based on invoice data
   * Used for testing and verification
   */
  static generateDeterministicIRN(invoice: Invoice, seed?: string): string {
    const supplier = getSupplier(invoice);
    const customer = getCustomer(invoice);
    const totalAmount = getTotalAmount(invoice);
    
    if (!supplier) {
      throw new Error('Supplier information is required for IRN generation');
    }
    
    const dataToHash = JSON.stringify({
      invoiceNumber: invoice.invoiceNumber,
      supplierId: supplier.id,
      customerId: customer?.id,
      totalAmount: totalAmount.toString(),
      seed: seed || ''
    });

    const hash = crypto
      .createHash('sha256')
      .update(dataToHash)
      .digest('hex');

    // Take first 8 characters of hash as service ID
    const serviceId = hash.substring(0, 8).toUpperCase();
    const invoiceNumber = this.sanitizeInvoiceNumber(invoice.invoiceNumber);
    const dateStamp = this.formatDate(invoice.issueDate);

    return `${invoiceNumber}-${serviceId}-${dateStamp}`;
  }
}