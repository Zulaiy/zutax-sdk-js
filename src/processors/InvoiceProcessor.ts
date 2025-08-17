/**
 * InvoiceProcessor - Handles invoice validation and processing
 */

import { validateInvoiceInput } from '../validation/input-schemas';
import { Invoice, InvoiceInput, ValidationError } from '../models/invoice';
import { InvoiceBuilder } from '../builders/InvoiceBuilder';
import { InvoiceValidator } from '../validation/validator';
import { IRNGenerator } from '../crypto/irn';
import { FIRSQRCodeGenerator } from '../crypto/firs-qrcode';
import { BusinessContext } from '../config';
import Decimal from 'decimal.js';

export interface ProcessingResult {
  success: boolean;
  invoice?: Invoice;
  irn?: string;
  qrCode?: string;
  errors?: ValidationError[];
  warnings?: string[];
}

export class InvoiceProcessor {
  /**
   * Main processing function - converts input to complete invoice
   */
  static async processInvoice(
    invoiceInput: InvoiceInput,
    businessContext?: BusinessContext
  ): Promise<ProcessingResult> {
    try {
      // 1. VALIDATE INPUT
      const validation = validateInvoiceInput(invoiceInput);
      if (!validation.success) {
        return {
          success: false,
          errors: validation.errors?.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message,
            code: 'VALIDATION_ERROR'
          })) || []
        };
      }

      // 2. BUILD INVOICE
      const builder = this.createInvoiceBuilder(validation.data, businessContext);
      const invoice = builder.build();

      // 3. FINAL VALIDATION
      const validationResult = InvoiceValidator.validateInvoice(invoice);
      if (!validationResult.valid) {
        return {
          success: false,
          errors: validationResult.errors,
          warnings: validationResult.warnings?.map(w => w.message) || []
        };
      }

      // 4. GENERATE IRN & QR CODE
      const irn = IRNGenerator.generateIRN(invoice);
      invoice.irn = irn;

      const qrCode = await FIRSQRCodeGenerator.generateQRCode(invoice, irn);
      invoice.qrCode = qrCode;

      return {
        success: true,
        invoice,
        irn,
        qrCode,
        warnings: []
      };

    } catch (error) {
      return {
        success: false,
        errors: [{
          field: 'general',
          message: error instanceof Error ? error.message : 'Unknown processing error',
          code: 'PROCESSING_ERROR'
        }],
        warnings: []
      };
    }
  }

  /**
   * Creates invoice builder with input data
   */
  private static createInvoiceBuilder(
    input: InvoiceInput,
    context?: BusinessContext
  ): InvoiceBuilder {
    const builder = new InvoiceBuilder(context)
      .setBusinessId(input.business_id)
      .setInvoiceNumber(input.invoiceNumber)
      .setInvoiceType(input.invoiceType)
      .setDocumentCurrencyCode(input.document_currency_code || 'NGN')
      .setTaxCurrencyCode(input.tax_currency_code || 'NGN')
      .setIssueDate(input.issueDate);

    // Optional fields
    if (input.dueDate) builder.setDueDate(input.dueDate);
    if (input.note) builder.setNote(input.note);

    // Parties
    builder.setAccountingSupplierParty(input.accounting_supplier_party);
    builder.setAccountingCustomerParty(input.accounting_customer_party);

    // Line items
    input.invoice_line.forEach(lineItemInput => {
      const lineItem: any = {
        hsn_code: lineItemInput.hsn_code,
        product_category: lineItemInput.product_category,
        discount_rate: lineItemInput.discount_rate,
        discount_amount: lineItemInput.discount_amount,
        fee_rate: lineItemInput.fee_rate,
        fee_amount: lineItemInput.fee_amount,
        invoiced_quantity: lineItemInput.invoiced_quantity,
        line_extension_amount: lineItemInput.line_extension_amount,
        item: lineItemInput.item,
        price: lineItemInput.price,
        // Legacy compatibility
        id: '',
        description: lineItemInput.item.description,
        hsnCode: lineItemInput.hsn_code,
        quantity: lineItemInput.invoiced_quantity,
        unitPrice: new Decimal(lineItemInput.price.price_amount),
        unitOfMeasure: lineItemInput.price.price_unit || 'PIECE',
        discount: lineItemInput.discount_amount ? new Decimal(lineItemInput.discount_amount) : undefined,
        discountRate: lineItemInput.discount_rate,
        taxes: [],
        totalTax: new Decimal(0),
        lineTotal: new Decimal(lineItemInput.line_extension_amount || (lineItemInput.invoiced_quantity * lineItemInput.price.price_amount)),
        netAmount: new Decimal(lineItemInput.line_extension_amount || (lineItemInput.invoiced_quantity * lineItemInput.price.price_amount))
      };

      builder.addLineItem(lineItem);
    });

    // Metadata
    if (input.metadata) {
      Object.entries(input.metadata).forEach(([key, value]) => {
        builder.addMetadata(key, value);
      });
    }

    return builder;
  }

  /**
   * Validates invoice input data
   */
  static validateInput(input: any): { valid: boolean; errors: ValidationError[] } {
    const validation = validateInvoiceInput(input);

    if (validation.success) {
      return { valid: true, errors: [] };
    }

    const errors: ValidationError[] = validation.errors?.errors.map(err => ({
      field: err.path.join('.'),
      message: err.message,
      code: 'VALIDATION_ERROR'
    })) || [];

    return {
      valid: false,
      errors
    };
  }
}