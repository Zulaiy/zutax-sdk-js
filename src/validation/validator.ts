import { z } from 'zod';
import { InvoiceSchema, LineItemSchema } from './schemas';
import { Invoice, InvoiceValidationResult, ValidationError, ValidationWarning, LegalMonetaryTotal } from '../models/invoice';
import { LineItem } from '../models/lineItem';
import { INVOICE_TYPES } from '../config/constants';

// Define a type for the invoice with Decimal objects for calculations
interface DecimalLegalMonetaryTotal extends Omit<LegalMonetaryTotal, 'line_extension_amount' | 'tax_exclusive_amount' | 'tax_inclusive_amount' | 'payable_amount'> {
  line_extension_amount: Decimal;
  tax_exclusive_amount: Decimal;
  tax_inclusive_amount: Decimal;
  payable_amount: Decimal;
}

interface DecimalInvoice extends Omit<Invoice, 'legal_monetary_total'> {
  legal_monetary_total: DecimalLegalMonetaryTotal;
}
// Removed compatibility utilities - using direct FIRS-compliant access
import Decimal from 'decimal.js';

export class InvoiceValidator {
  static validateInvoice(invoice: any): InvoiceValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    try {
      // Schema validation
      const validatedInvoice = InvoiceSchema.parse(invoice);

      const convertedInvoice = this.convertToDecimalInvoice(validatedInvoice as unknown as Invoice);

      // Business rule validation
      this.validateBusinessRules(convertedInvoice, errors, warnings);

      // Tax validation
      this.validateTaxCalculations(convertedInvoice, errors, warnings);

      // Total validation
      this.validateTotals(convertedInvoice, errors, warnings);

      return {
        valid: errors.length === 0,
        errors,
        warnings,
        ...(errors.length === 0 && { invoice: validatedInvoice as unknown as Invoice })
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        error.errors.forEach(err => {
          errors.push({
            field: err.path.join('.'),
            message: err.message,
            code: 'SCHEMA_VALIDATION_ERROR'
          });
        });
      } else {
        errors.push({
          field: 'general',
          message: error instanceof Error ? error.message : 'Unknown validation error',
          code: 'UNKNOWN_ERROR'
        });
      }

      return {
        valid: false,
        errors,
        warnings
      };
    }
  }

  private static convertToDecimalInvoice(invoice: Invoice): DecimalInvoice {
    // This function should ensure all number fields are converted to Decimal
    // The input 'invoice' is already parsed by Zod, so we assume structure is correct
    const convertedInvoice: any = { ...invoice };

    if (convertedInvoice.legal_monetary_total) {
        convertedInvoice.legal_monetary_total = {
            line_extension_amount: new Decimal(convertedInvoice.legal_monetary_total.line_extension_amount),
            tax_exclusive_amount: new Decimal(convertedInvoice.legal_monetary_total.tax_exclusive_amount),
            tax_inclusive_amount: new Decimal(convertedInvoice.legal_monetary_total.tax_inclusive_amount),
            payable_amount: new Decimal(convertedInvoice.legal_monetary_total.payable_amount),
        };
    }

    if (convertedInvoice.invoice_line) {
        convertedInvoice.invoice_line = convertedInvoice.invoice_line.map((item: any) => ({
            ...item,
            invoiced_quantity: new Decimal(item.invoiced_quantity),
            line_extension_amount: new Decimal(item.line_extension_amount),
            price: {
                ...item.price,
                price_amount: new Decimal(item.price.price_amount),
            },
            item: {
                ...item.item,
                classified_tax_category: item.item.classified_tax_category.map((tax: any) => ({
                    ...tax,
                    percent: new Decimal(tax.percent),
                })),
            },
        }));
    }

    return convertedInvoice as DecimalInvoice;
  }

  private static validateBusinessRules(
    invoice: DecimalInvoice,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    // Check invoice number format
    if (!/^[A-Z0-9\-\/]+$/i.test(invoice.invoiceNumber)) {
      warnings.push({
        field: 'invoiceNumber',
        message: 'Invoice number should contain only alphanumeric characters, hyphens, and slashes',
        code: 'INVOICE_NUMBER_FORMAT'
      });
    }

    // Check for duplicate line items
    const descriptions = invoice.invoice_line.map(item => item.item.description);
    const uniqueDescriptions = new Set(descriptions);
    if (descriptions.length !== uniqueDescriptions.size) {
        warnings.push({
            field: 'invoice_line',
            message: 'Duplicate line item descriptions detected',
            code: 'DUPLICATE_LINE_ITEMS'
        });
    }

    // Validate HSN codes if present
    invoice.invoice_line.forEach((item, index) => {
        if (item.hsn_code && !/^\d{4,8}$/.test(item.hsn_code)) {
            errors.push({
                field: `invoice_line[${index}].hsn_code`,
                message: 'HSN code must be 4-8 digits',
                code: 'INVALID_HSN_CODE'
            });
        }
    });

    // Check if supplier and customer are different
    const supplier = invoice.accounting_supplier_party;
    const customer = invoice.accounting_customer_party;
    
    if (supplier && customer && supplier.id === customer.id) {
        errors.push({
            field: 'accounting_customer_party',
            message: 'Customer cannot be the same as a supplier',
            code: 'SAME_PARTY_ERROR'
        });
    }

    // Validate credit/debit notes
    if (invoice.invoiceType === INVOICE_TYPES.CREDIT_NOTE || invoice.invoiceType === INVOICE_TYPES.DEBIT_NOTE) {
        if (!invoice.billing_reference || invoice.billing_reference.length === 0) {
            errors.push({
                field: 'billing_reference',
                message: `Billing reference is required for ${invoice.invoiceType}`,
                code: 'MISSING_REFERENCE'
            });
        }
    }
  }

  private static validateTaxCalculations(
    invoice: DecimalInvoice,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    // This validation is complex with the new structure and is better handled by a dedicated tax service.
    // For now, we will perform a basic check on the overall tax total.
    if (!invoice.tax_total || invoice.tax_total.length === 0) {
        warnings.push({
            field: 'tax_total',
            message: 'Tax total is missing or empty.',
            code: 'MISSING_TAX_TOTAL',
        });
        return;
    }

    const calculatedTaxTotal = invoice.tax_total.reduce((sum, taxSubtotal) => {
        return sum.plus(new Decimal(taxSubtotal.tax_amount));
    }, new Decimal(0));

    const statedTaxTotal = invoice.legal_monetary_total.tax_inclusive_amount.minus(invoice.legal_monetary_total.tax_exclusive_amount);

    if (!calculatedTaxTotal.equals(statedTaxTotal)) {
        errors.push({
            field: 'tax_total',
            message: `Calculated tax total (${calculatedTaxTotal.toFixed(2)}) does not match the difference between tax inclusive and exclusive amounts (${statedTaxTotal.toFixed(2)}).`,
            code: 'TAX_TOTAL_MISMATCH',
        });
    }
  }

  private static validateTotals(
    invoice: DecimalInvoice,
    errors: ValidationError[],
    warnings: ValidationWarning[]
  ): void {
    const tolerance = new Decimal(0.01);

    // Calculate expected line extension amount (subtotal)
    const expectedLineExtensionAmount = invoice.invoice_line.reduce((sum, item) => {
        // The line items are not yet converted to Decimal, so we do it here
        return sum.plus(new Decimal(item.line_extension_amount || 0));
    }, new Decimal(0));

    if (!expectedLineExtensionAmount.minus(invoice.legal_monetary_total.line_extension_amount).abs().lessThanOrEqualTo(tolerance)) {
        errors.push({
            field: 'legal_monetary_total.line_extension_amount',
            message: `Subtotal (line extension amount) mismatch. Expected: ${expectedLineExtensionAmount.toFixed(2)}, Got: ${invoice.legal_monetary_total.line_extension_amount.toFixed(2)}`,
            code: 'SUBTOTAL_CALCULATION_ERROR'
        });
    }

    // Calculate expected tax exclusive amount
    // This is typically subtotal minus allowances plus charges.
    // For simplicity, we'll check consistency.
    const expectedTaxExclusiveAmount = invoice.legal_monetary_total.line_extension_amount; // Simplified assumption, this is already a Decimal
    if (!expectedTaxExclusiveAmount.minus(invoice.legal_monetary_total.tax_exclusive_amount).abs().lessThanOrEqualTo(tolerance)) {
        warnings.push({
            field: 'legal_monetary_total.tax_exclusive_amount',
            message: `Tax exclusive amount seems inconsistent with the line extension amount.`,
            code: 'TAX_EXCLUSIVE_AMOUNT_INCONSISTENT'
        });
    }

    // Calculate expected tax inclusive amount
    const taxTotal = invoice.tax_total ? invoice.tax_total.reduce((sum, subtotal) => sum.plus(new Decimal(subtotal.tax_amount)), new Decimal(0)) : new Decimal(0);
    const expectedTaxInclusiveAmount = invoice.legal_monetary_total.tax_exclusive_amount.plus(taxTotal);

    if (!expectedTaxInclusiveAmount.minus(invoice.legal_monetary_total.tax_inclusive_amount).abs().lessThanOrEqualTo(tolerance)) {
        errors.push({
            field: 'legal_monetary_total.tax_inclusive_amount',
            message: `Tax inclusive amount mismatch. Expected: ${expectedTaxInclusiveAmount.toFixed(2)}, Got: ${invoice.legal_monetary_total.tax_inclusive_amount.toFixed(2)}`,
            code: 'TAX_INCLUSIVE_AMOUNT_ERROR'
        });
    }

    // Check if payable amount matches tax inclusive amount
    if (!invoice.legal_monetary_total.payable_amount.equals(invoice.legal_monetary_total.tax_inclusive_amount)) {
        errors.push({
            field: 'legal_monetary_total.payable_amount',
            message: `Payable amount must equal tax inclusive amount.`,
            code: 'PAYABLE_AMOUNT_ERROR'
        });
    }
  }

  static validateLineItem(lineItem: any): ValidationError[] {
    const errors: ValidationError[] = [];

    try {
      LineItemSchema.parse(lineItem);
    } catch (error) {
      if (error instanceof z.ZodError) {
        error.errors.forEach(err => {
          errors.push({
            field: err.path.join('.'),
            message: err.message,
            code: 'SCHEMA_VALIDATION_ERROR'
          });
        });
      }
    }

    return errors;
  }
}