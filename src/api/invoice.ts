import { apiClient } from './client';
import { resourceCache, ResourceCache } from '../cache/ResourceCache';
import { API_ENDPOINTS } from '../config/constants';
import { Invoice, InvoiceValidationResult, TaxTotal } from '../models/invoice';
import { InvoiceValidator } from '../validation/validator';
import { IRNGenerator } from '../crypto/irn';
import { LineItem, Tax } from '../models/lineItem';
import { FIRSQRCodeGenerator } from '../crypto/firs-qrcode';
// Removed compatibility utilities - using direct FIRS-compliant access

export interface FIRSValidationResponse {
  success: boolean;
  irn?: string;
  message?: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
  warnings?: Array<{
    field: string;
    message: string;
  }>;
}

export interface InvoiceSubmissionResult {
  success: boolean;
  irn?: string;
  qrCode?: string;
  signature?: string;
  validationResult: InvoiceValidationResult;
  firsResponse?: FIRSValidationResponse;
  submittedAt?: Date;
}

export class InvoiceAPI {
  /**
   * Validates invoice locally
   */
  static validateLocal(invoice: Invoice): InvoiceValidationResult {
    return InvoiceValidator.validateInvoice(invoice);
  }

  /**
   * Validates invoice with FIRS API
   */
  static async validateWithFIRS(
    invoice: Invoice,
    useCache: boolean = false
  ): Promise<FIRSValidationResponse> {
    const cacheKey = ResourceCache.createKey(
      ResourceCache.KEY_PREFIXES.VALIDATED_INVOICE,
      invoice.invoiceNumber
    );

    if (useCache) {
      const cached = resourceCache.get<FIRSValidationResponse>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const response = await apiClient.post<FIRSValidationResponse>(
        API_ENDPOINTS.VALIDATE_INVOICE,
        this.prepareInvoiceForAPI(invoice)
      );

      if (response.success && response.data) {
        // Cache successful validation for 5 minutes
        if (response.data.success) {
          resourceCache.set(cacheKey, response.data, 300);
        }
        return response.data;
      }

      return {
        success: false,
        message: response.error || 'Validation failed',
        errors: []
      };
    } catch (error) {
      console.error('FIRS validation error:', error);
      return {
        success: false,
        message: 'Failed to connect to FIRS API',
        errors: []
      };
    }
  }

  /**
   * Submits invoice for processing
   */
  static async submitInvoice(invoice: Invoice): Promise<InvoiceSubmissionResult> {
    // Step 1: Local validation
    const localValidation = this.validateLocal(invoice);
    
    if (!localValidation.valid) {
      return {
        success: false,
        validationResult: localValidation,
        submittedAt: new Date()
      };
    }

    // Step 2: Generate IRN
    const irn = IRNGenerator.generateIRN(invoice);
    invoice.irn = irn;

    // Step 3: Digital signature not needed for FIRS submission

    // Step 4: Generate QR code
    const qrCode = await FIRSQRCodeGenerator.generateQRCode(
      invoice,
      irn
    );
    invoice.qrCode = qrCode;

    // Step 5: Validate with FIRS
    const firsValidation = await this.validateWithFIRS(invoice);

    // Step 6: Return result
    return {
      success: firsValidation.success,
      irn: firsValidation.success ? irn : '',
      qrCode: firsValidation.success ? qrCode : '',
      signature: '', // Not needed for FIRS submission
      validationResult: localValidation,
      firsResponse: firsValidation,
      submittedAt: new Date()
    };
  }

  /**
   * Prepares invoice for API submission
   */
  private static prepareInvoiceForAPI(invoice: Invoice): any {
    const { accounting_supplier_party: supplier, accounting_customer_party: customer, invoice_line: lineItems, legal_monetary_total: totals } = invoice;

    if (!supplier) {
      throw new Error('Supplier information is required');
    }
    if (!customer) {
      throw new Error('Customer information is required');
    }
    if (!lineItems) {
      throw new Error('Line items are required');
    }
    if (!totals) {
      throw new Error('Legal monetary total is required');
    }

    const totalDiscount = (invoice.allowance_charge || []).reduce((sum, charge) => {
        return sum + (charge.charge_indicator ? 0 : charge.amount);
    }, 0);

    return {
      invoiceNumber: invoice.invoiceNumber,
      invoiceType: invoice.invoiceType,
      issueDate: invoice.issueDate.toISOString(),
      dueDate: invoice.dueDate?.toISOString(),
      supplier: supplier,
      customer: customer,
      lineItems: lineItems.map((item: LineItem) => ({
        ...item,
        taxes: (item.taxes || []).map((tax: Tax) => ({
          ...tax,
          amount: tax.amount.toString(),
        })),
        unitPrice: item.price.price_amount.toString(),
        lineTotal: item.line_extension_amount?.toString(),
      })),
      document_currency_code: invoice.document_currency_code,
      tax_currency_code: invoice.tax_currency_code,
      subtotal: totals.line_extension_amount.toString(),
      totalDiscount: totalDiscount.toString(),
      totalTax: (totals.tax_inclusive_amount - totals.tax_exclusive_amount).toString(),
      totalAmount: totals.payable_amount.toString(),
      paymentTerms: invoice.payment_terms_note,
      paymentMethod: invoice.payment_means?.[0]?.payment_means_code,
      notes: invoice.note,
      referenceNumber: invoice.buyer_reference,
      purchaseOrderNumber: invoice.order_reference,
      deliveryNote: invoice.dispatch_document_reference?.irn,
      irn: invoice.irn,
      digitalSignature: invoice.digitalSignature,
      metadata: invoice.metadata,
    };
  }

  /**
   * Retrieves invoice status by IRN
   */
  static async getInvoiceStatus(irn: string): Promise<{
    status: string;
    message?: string;
    invoice?: any;
  }> {
    try {
      const response = await apiClient.get(`/api/v1/invoice/status/${irn}`);
      
      if (response.success && response.data) {
        return response.data;
      }

      return {
        status: 'UNKNOWN',
        message: 'Failed to retrieve invoice status'
      };
    } catch (error) {
      console.error('Error retrieving invoice status:', error);
      return {
        status: 'ERROR',
        message: 'Failed to connect to FIRS API'
      };
    }
  }

  /**
   * Cancels an invoice
   */
  static async cancelInvoice(
    irn: string,
    reason: string
  ): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await apiClient.post('/api/v1/invoice/cancel', {
        irn,
        reason,
        cancelledAt: new Date().toISOString()
      });

      if (response.success) {
        // Clear cache for this invoice
        const cacheKey = ResourceCache.createKey(
          ResourceCache.KEY_PREFIXES.VALIDATED_INVOICE,
          irn
        );
        resourceCache.delete(cacheKey);

        return {
          success: true,
          message: 'Invoice cancelled successfully'
        };
      }

      return {
        success: false,
        message: response.error || 'Failed to cancel invoice'
      };
    } catch (error) {
      console.error('Error cancelling invoice:', error);
      return {
        success: false,
        message: 'Failed to connect to FIRS API'
      };
    }
  }

  /**
   * Batch validates multiple invoices
   */
  static async batchValidate(
    invoices: Invoice[]
  ): Promise<InvoiceSubmissionResult[]> {
    const results: InvoiceSubmissionResult[] = [];

    // Process in chunks to avoid overwhelming the API
    const chunkSize = 10;
    for (let i = 0; i < invoices.length; i += chunkSize) {
      const chunk = invoices.slice(i, i + chunkSize);
      const chunkResults = await Promise.all(
        chunk.map(invoice => this.submitInvoice(invoice))
      );
      results.push(...chunkResults);
    }

    return results;
  }

  /**
   * Verifies an IRN signature (not used for FIRS submission)
   */
  static verifyIRN(
    irn: string,
    signature: string,
    publicKey?: string
  ): boolean {
    // FIRS verification is done server-side, not client-side
    console.warn('IRN verification should be done through FIRS API');
    return false;
  }
}