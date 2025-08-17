/**
 * Zod validation schemas for FIRS invoice input validation
 */

import { z } from 'zod';
import { INVOICE_TYPES, TAX_CATEGORIES, isValidInvoiceTypeCode, isValidTaxCategoryCode } from '../config/constants.js';

// === ADDRESS SCHEMAS ===

export const PartyAddressSchema = z.object({
  street_name: z.string()
    .min(1, 'Street name is required')
    .max(255, 'Street name too long'),
  city_name: z.string()
    .min(1, 'City name is required')
    .max(100, 'City name too long'),
  postal_zone: z.string()
    .regex(/^\d{6}$/, 'Postal code must be 6 digits')
    .optional(),
  lga: z.string()
    .max(50, 'LGA name too long')
    .optional(),
  state: z.string()
    .max(50, 'State name too long')
    .optional(),
  country: z.string()
    .length(2, 'Country must be 2-letter ISO code')
    .default('NG')
});

// === PARTY SCHEMAS ===

export const PartySchema = z.object({
  party_name: z.string()
    .min(1, 'Party name is required')
    .max(255, 'Party name too long'),
  tin: z.string()
    .regex(/^\d{8,14}$/, 'TIN must be 8-14 digits')
    .min(1, 'TIN is required'),
  email: z.string()
    .email('Invalid email format')
    .max(255, 'Email too long'),
  telephone: z.string()
    .regex(/^\+?[\d\s\-\(\)]{7,20}$/, 'Invalid phone number format')
    .optional(),
  business_description: z.string()
    .max(500, 'Business description too long')
    .optional(),
  postal_address: PartyAddressSchema
});

// === BUSINESS CONTEXT SCHEMA ===

export const BusinessContextSchema = z.object({
  businessId: z.string().uuid('Business ID must be a valid UUID'),
  serviceId: z.string().optional(),
  businessName: z.string().optional(),
  paymentBaseUrl: z.string().url('Payment base URL must be valid').optional(),
  customFields: z.record(z.any()).optional()
});

// === LINE ITEM SCHEMAS ===

export const LineItemSchema = z.object({
  hsn_code: z.string()
    .regex(/^\d{4,8}$/, 'HSN code must be 4-8 digits')
    .optional(),
  product_category: z.enum(['GOODS', 'SERVICES', 'MIXED']).optional(),
  discount_rate: z.number().min(0).max(100, 'Discount rate must be between 0 and 100').optional(),
  discount_amount: z.number().min(0, 'Discount amount cannot be negative').optional(),
  fee_rate: z.number().min(0, 'Fee rate cannot be negative').optional(),
  fee_amount: z.number().min(0, 'Fee amount cannot be negative').optional(),
  invoiced_quantity: z.number().positive('Quantity must be positive'),
  line_extension_amount: z.number().min(0, 'Line extension amount cannot be negative').optional(),
  item: z.object({
    name: z.string().min(1, 'Item name is required').max(255, 'Item name too long'),
    description: z.string().min(1, 'Item description is required').max(1000, 'Item description too long'),
    sellers_item_identification: z.string().max(50, 'Item identification too long').optional()
  }),
  price: z.object({
    price_amount: z.number().min(0, 'Price amount cannot be negative'),
    base_quantity: z.number().positive('Base quantity must be positive').optional().default(1),
    price_unit: z.string().max(10, 'Price unit too long').optional().default('PIECE')
  })
});

// === TAX CATEGORY SCHEMA ===

export const TaxCategorySchema = z.object({
  id: z.string().refine(isValidTaxCategoryCode, 'Invalid tax category code'),
  percent: z.number().min(0).max(100, 'Tax percentage must be between 0 and 100')
});

export const TaxSubtotalSchema = z.object({
  taxable_amount: z.number().min(0, 'Taxable amount cannot be negative'),
  tax_amount: z.number().min(0, 'Tax amount cannot be negative'),
  tax_category: TaxCategorySchema
});

export const TaxTotalSchema = z.object({
  tax_amount: z.number().min(0, 'Tax amount cannot be negative'),
  tax_subtotal: z.array(TaxSubtotalSchema)
});

// === ALLOWANCE/CHARGE SCHEMA ===

export const AllowanceChargeSchema = z.object({
  charge_indicator: z.boolean(),
  amount: z.number().min(0, 'Amount cannot be negative')
});

// === PAYMENT SCHEMAS ===

export const PaymentMeansSchema = z.object({
  payment_means_code: z.string().min(1, 'Payment means code is required'),
  payment_due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Payment due date must be in YYYY-MM-DD format')
});

// === DOCUMENT REFERENCE SCHEMAS ===

export const DocumentReferenceSchema = z.object({
  irn: z.string().min(1, 'IRN is required'),
  issue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Issue date must be in YYYY-MM-DD format')
});

export const InvoiceDeliveryPeriodSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format')
});

// === LEGAL MONETARY TOTAL SCHEMA ===

export const LegalMonetaryTotalSchema = z.object({
  line_extension_amount: z.number().min(0, 'Line extension amount cannot be negative'),
  tax_exclusive_amount: z.number().min(0, 'Tax exclusive amount cannot be negative'),
  tax_inclusive_amount: z.number().min(0, 'Tax inclusive amount cannot be negative'),
  payable_amount: z.number().min(0, 'Payable amount cannot be negative')
});

// === INVOICE INPUT SCHEMA ===

export const InvoiceInputSchema = z.object({
  business_id: z.string().uuid('Business ID must be a valid UUID'),
  invoiceNumber: z.string()
    .min(1, 'Invoice number is required')
    .max(50, 'Invoice number too long')
    .regex(/^[A-Z0-9\-_\/]+$/, 'Invoice number can only contain alphanumeric characters, hyphens, underscores, and forward slashes'),
  invoiceType: z.string().refine(isValidInvoiceTypeCode, {
    message: 'Invalid invoice type code. Must be one of: 380, 381, 384, 385, 386, 388, 389, 390, 392, 393, 394, 395, 396, 397, 399, 400, 402, 404, 406, 408'
  }),
  issueDate: z.union([z.date(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Issue date must be in YYYY-MM-DD format')]),
  dueDate: z.union([z.date(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format')]).optional(),
  document_currency_code: z.string()
    .length(3, 'Currency code must be 3 characters')
    .regex(/^[A-Z]{3}$/, 'Currency code must be uppercase letters')
    .default('NGN'),
  tax_currency_code: z.string()
    .length(3, 'Currency code must be 3 characters')
    .regex(/^[A-Z]{3}$/, 'Currency code must be uppercase letters')
    .default('NGN'),
  
  // Optional date/time fields
  issue_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, 'Time must be in HH:MM:SS format').optional(),
  tax_point_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tax point date must be in YYYY-MM-DD format').optional(),
  actual_delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Actual delivery date must be in YYYY-MM-DD format').optional(),
  
  // Status and notes
  payment_status: z.string().optional().default('PENDING'),
  note: z.string().optional(),
  payment_terms_note: z.string().optional(),
  
  // Reference fields
  accounting_cost: z.string().optional(),
  buyer_reference: z.string().optional(),
  order_reference: z.string().optional(),
  
  // Delivery period
  invoice_delivery_period: InvoiceDeliveryPeriodSchema.optional(),
  
  // Document references
  billing_reference: z.array(DocumentReferenceSchema).optional(),
  dispatch_document_reference: DocumentReferenceSchema.optional(),
  receipt_document_reference: DocumentReferenceSchema.optional(),
  originator_document_reference: DocumentReferenceSchema.optional(),
  contract_document_reference: DocumentReferenceSchema.optional(),
  additional_document_reference: z.array(DocumentReferenceSchema).optional(),
  
  // Parties (required)
  accounting_supplier_party: PartySchema,
  accounting_customer_party: PartySchema,
  payee_party: PartySchema.optional(),
  bill_party: PartySchema.optional(),
  ship_party: PartySchema.optional(),
  tax_representative_party: PartySchema.optional(),
  
  // Payment means
  payment_means: z.array(PaymentMeansSchema).optional(),
  
  // Allowances/charges
  allowance_charge: z.array(AllowanceChargeSchema).optional(),
  
  // Tax totals
  tax_total: z.array(TaxTotalSchema).optional(),
  
  // Legal monetary total (auto-calculated if not provided)
  legal_monetary_total: LegalMonetaryTotalSchema.optional(),
  
  // Line items (required)
  invoice_line: z.array(LineItemSchema).min(1, 'At least one line item is required'),
  
  // Metadata
  metadata: z.record(z.any()).optional()
}).refine(
  (data) => {
    // Ensure due date is not before issue date
    if (data.dueDate && data.issueDate) {
      const issueDate = typeof data.issueDate === 'string' ? new Date(data.issueDate) : data.issueDate;
      const dueDate = typeof data.dueDate === 'string' ? new Date(data.dueDate) : data.dueDate;
      return dueDate >= issueDate;
    }
    return true;
  },
  {
    message: 'Due date cannot be before issue date',
    path: ['dueDate']
  }
).refine(
  (data) => {
    // Ensure tax currency matches document currency for NGN
    if (data.document_currency_code === 'NGN') {
      return data.tax_currency_code === 'NGN';
    }
    return true;
  },
  {
    message: 'Tax currency must match document currency for NGN transactions',
    path: ['tax_currency_code']
  }
).refine(
  (data) => {
    // Validate line items have consistent pricing
    return data.invoice_line.every(item => {
      if (item.line_extension_amount) {
        const expectedAmount = item.invoiced_quantity * item.price.price_amount;
        const actualAmount = item.line_extension_amount;
        const discountAmount = item.discount_amount || 0;
        return Math.abs(actualAmount - (expectedAmount - discountAmount)) < 0.01;
      }
      return true;
    });
  },
  {
    message: 'Line extension amount must equal (quantity × price) - discount',
    path: ['invoice_line']
  }
);

// === VALIDATION UTILITIES ===

export function validateInvoiceInput(data: any): {
  success: boolean;
  data?: any;
  errors?: z.ZodError;
} {
  try {
    const validated = InvoiceInputSchema.parse(data);
    return { success: true, data: validated };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error };
    }
    throw error;
  }
}