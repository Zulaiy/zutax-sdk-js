import { z } from 'zod';
import { INVOICE_TYPES, TAX_CATEGORIES } from '../config/constants';

// FIRS-specific validation schemas

export const DocumentReferenceSchema = z.object({
  irn: z.string().min(1, 'IRN is required'),
  issue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
});

export const InvoiceDeliveryPeriodSchema = z.object({
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format')
}).refine(
  (data) => data.end_date >= data.start_date,
  {
    message: 'End date must be after or equal to start date',
    path: ['end_date']
  }
);

export const PaymentMeansSchema = z.object({
  payment_means_code: z.string().min(1, 'Payment means code is required'),
  payment_due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Payment due date must be in YYYY-MM-DD format')
});

export const AllowanceChargeSchema = z.object({
  charge_indicator: z.boolean(),
  amount: z.number().min(0, 'Amount must be non-negative')
});

export const TaxCategorySchema = z.object({
  id: z.enum([
    TAX_CATEGORIES.STANDARD_GST,
    TAX_CATEGORIES.REDUCED_GST,
    TAX_CATEGORIES.ZERO_GST,
    TAX_CATEGORIES.STANDARD_VAT,
    TAX_CATEGORIES.REDUCED_VAT,
    TAX_CATEGORIES.ZERO_VAT,
    TAX_CATEGORIES.STATE_SALES_TAX,
    TAX_CATEGORIES.LOCAL_SALES_TAX,
    TAX_CATEGORIES.ALCOHOL_EXCISE_TAX,
    TAX_CATEGORIES.TOBACCO_EXCISE_TAX,
    TAX_CATEGORIES.FUEL_EXCISE_TAX,
    TAX_CATEGORIES.CORPORATE_INCOME_TAX,
    TAX_CATEGORIES.PERSONAL_INCOME_TAX,
    TAX_CATEGORIES.SOCIAL_SECURITY_TAX,
    TAX_CATEGORIES.MEDICARE_TAX,
    TAX_CATEGORIES.REAL_ESTATE_TAX,
    TAX_CATEGORIES.PERSONAL_PROPERTY_TAX,
    TAX_CATEGORIES.CARBON_TAX,
    TAX_CATEGORIES.PLASTIC_TAX,
    TAX_CATEGORIES.IMPORT_DUTY,
    TAX_CATEGORIES.EXPORT_DUTY,
    TAX_CATEGORIES.LUXURY_TAX,
    TAX_CATEGORIES.SERVICE_TAX,
    TAX_CATEGORIES.TOURISM_TAX
  ] as const),
  percent: z.number().min(0).max(100)
});

export const TaxSubtotalSchema = z.object({
  taxable_amount: z.number().min(0),
  tax_amount: z.number().min(0),
  tax_category: TaxCategorySchema
});

export const TaxTotalSchema = z.object({
  tax_amount: z.number().min(0),
  tax_subtotal: z.array(TaxSubtotalSchema).min(1)
});

export const LegalMonetaryTotalSchema = z.object({
  line_extension_amount: z.number().min(0),
  tax_exclusive_amount: z.number().min(0),
  tax_inclusive_amount: z.number().min(0),
  payable_amount: z.number().min(0)
});

// Address Schema
export const AddressSchema = z.object({
  streetAddress: z.string().min(1, 'Street address is required'),
  additionalStreetAddress: z.string().optional(),
  city: z.string().min(1, 'City is required'),
  postalCode: z.string().optional(),
  stateCode: z.string().length(2, 'State code must be 2 characters'),
  countryCode: z.string().length(2, 'Country code must be 2 characters').default('NG'),
  lgaCode: z.string().optional()
});

// Party Schema
export const PartySchema = z.object({
  id: z.string().uuid('Invalid party ID format'),
  name: z.string().min(1, 'Party name is required'),
  taxId: z.string().optional(),
  registrationNumber: z.string().optional(),
  email: z.string().email('Invalid email format').optional(),
  phone: z.string().regex(/^\+?[\d\s\-()]+$/, 'Invalid phone format').optional(),
  address: AddressSchema,
  contactPerson: z.string().optional(),
  businessType: z.enum(['B2B', 'B2C', 'B2G']).optional()
});

// Supplier Schema
export const SupplierSchema = PartySchema.extend({
  businessId: z.string().min(1, 'Business ID is required'),
  tradeName: z.string().optional(),
  industryClassification: z.string().optional()
});

// Customer Schema
export const CustomerSchema = PartySchema.extend({
  customerType: z.enum(['INDIVIDUAL', 'BUSINESS', 'GOVERNMENT']),
  loyaltyNumber: z.string().optional()
});

// Tax Schema
export const TaxSchema = z.object({
  category: z.enum([
    TAX_CATEGORIES.STANDARD_GST,
    TAX_CATEGORIES.REDUCED_GST,
    TAX_CATEGORIES.ZERO_GST,
    TAX_CATEGORIES.STANDARD_VAT,
    TAX_CATEGORIES.REDUCED_VAT,
    TAX_CATEGORIES.ZERO_VAT,
    TAX_CATEGORIES.STATE_SALES_TAX,
    TAX_CATEGORIES.LOCAL_SALES_TAX,
    TAX_CATEGORIES.ALCOHOL_EXCISE_TAX,
    TAX_CATEGORIES.TOBACCO_EXCISE_TAX,
    TAX_CATEGORIES.FUEL_EXCISE_TAX,
    TAX_CATEGORIES.CORPORATE_INCOME_TAX,
    TAX_CATEGORIES.PERSONAL_INCOME_TAX,
    TAX_CATEGORIES.SOCIAL_SECURITY_TAX,
    TAX_CATEGORIES.MEDICARE_TAX,
    TAX_CATEGORIES.REAL_ESTATE_TAX,
    TAX_CATEGORIES.PERSONAL_PROPERTY_TAX,
    TAX_CATEGORIES.CARBON_TAX,
    TAX_CATEGORIES.PLASTIC_TAX,
    TAX_CATEGORIES.IMPORT_DUTY,
    TAX_CATEGORIES.EXPORT_DUTY,
    TAX_CATEGORIES.LUXURY_TAX,
    TAX_CATEGORIES.SERVICE_TAX,
    TAX_CATEGORIES.TOURISM_TAX
  ] as const),
  rate: z.number().min(0).max(100),
  amount: z.number().min(0),
  exemptionReason: z.string().optional(),
  exemptionCode: z.string().optional()
});

// Line Item Schema
export const LineItemSchema = z.object({
  id: z.string(),
  description: z.string().min(1, 'Description is required'),
  hsnCode: z.string().regex(/^\d{4,8}$/, 'Invalid HSN code format').optional(),
  productCode: z.string().optional(),
  serviceCode: z.string().optional(),
  quantity: z.number().positive('Quantity must be positive'),
  unitPrice: z.number().min(0, 'Unit price cannot be negative'),
  unitOfMeasure: z.string().min(1, 'Unit of measure is required'),
  discount: z.number().min(0).optional(),
  discountRate: z.number().min(0).max(100).optional(),
  taxes: z.array(TaxSchema),
  totalTax: z.number().min(0),
  lineTotal: z.number().min(0),
  netAmount: z.number().min(0),
  notes: z.string().optional()
});

// Complete FIRS Invoice Schema
export const InvoiceSchema = z.object({
  // Core identification fields (mandatory)
  business_id: z.string().uuid('Business ID must be a valid UUID'),
  irn: z.string().min(1, 'IRN is required'),
  invoiceNumber: z.string().min(1, 'Invoice number is required'),
  invoiceType: z.enum([
    INVOICE_TYPES.CREDIT_NOTE,
    INVOICE_TYPES.COMMERCIAL_INVOICE,
    INVOICE_TYPES.DEBIT_NOTE,
    INVOICE_TYPES.SELF_BILLED_INVOICE,
    INVOICE_TYPES.FACTORED_INVOICE,
    INVOICE_TYPES.STATEMENT_OF_ACCOUNT,
    INVOICE_TYPES.PURCHASE_ORDER,
    INVOICE_TYPES.PROFORMA_INVOICE,
    INVOICE_TYPES.CONSIGNMENT_INVOICE,
    INVOICE_TYPES.SELF_BILLED_CREDIT_NOTE,
    INVOICE_TYPES.SELF_BILLED_INVOICE_ALT,
    INVOICE_TYPES.CREDIT_NOTE_REQUEST,
    INVOICE_TYPES.INVOICE_REQUEST,
    INVOICE_TYPES.FINAL_SETTLEMENT,
    INVOICE_TYPES.BILL_OF_LADING,
    INVOICE_TYPES.WAYBILL,
    INVOICE_TYPES.SHIPPING_INSTRUCTIONS,
    INVOICE_TYPES.CERTIFICATE_OF_ORIGIN,
    INVOICE_TYPES.CUSTOMS_DECLARATION,
    INVOICE_TYPES.PACKING_LIST
  ] as const),
  issueDate: z.date(),
  
  // Currency fields (mandatory)
  document_currency_code: z.string().length(3, 'Currency code must be 3 characters').default('NGN'),
  tax_currency_code: z.string().length(3, 'Tax currency code must be 3 characters').default('NGN'),
  
  // Party information (mandatory supplier)
  accounting_supplier_party: SupplierSchema,
  
  // Line items and totals (mandatory)
  invoice_line: z.array(LineItemSchema).min(1, 'At least one line item is required'),
  legal_monetary_total: LegalMonetaryTotalSchema,
  
  // Optional party information
  accounting_customer_party: CustomerSchema.optional(),
  payee_party: PartySchema.optional(),
  bill_party: PartySchema.optional(),
  ship_party: PartySchema.optional(),
  tax_representative_party: PartySchema.optional(),
  
  // Optional date/time fields
  dueDate: z.date().optional(),
  issue_time: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, 'Time must be in HH:MM:SS format').optional(),
  tax_point_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
  actual_delivery_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format').optional(),
  
  // Optional status and notes
  payment_status: z.string().default('PENDING'),
  note: z.string().optional(),
  
  // Optional reference fields
  accounting_cost: z.string().optional(),
  buyer_reference: z.string().optional(),
  order_reference: z.string().optional(),
  
  // Optional delivery period
  invoice_delivery_period: InvoiceDeliveryPeriodSchema.optional(),
  
  // Optional document references
  billing_reference: z.array(DocumentReferenceSchema).optional(),
  dispatch_document_reference: DocumentReferenceSchema.optional(),
  receipt_document_reference: DocumentReferenceSchema.optional(),
  originator_document_reference: DocumentReferenceSchema.optional(),
  contract_document_reference: DocumentReferenceSchema.optional(),
  additional_document_reference: z.array(DocumentReferenceSchema).optional(),
  
  // Optional payment and terms
  payment_means: z.array(PaymentMeansSchema).optional(),
  payment_terms_note: z.string().optional(),
  
  // Optional charges and taxes
  allowance_charge: z.array(AllowanceChargeSchema).optional(),
  tax_total: z.array(TaxTotalSchema).optional(),
  
  // Legacy/compatibility fields
  currency: z.string().optional(),
  exchangeRate: z.number().positive().optional(),
  subtotal: z.number().min(0).optional(),
  totalDiscount: z.number().min(0).optional(),
  totalTax: z.number().min(0).optional(),
  totalAmount: z.number().min(0).optional(),
  paymentTerms: z.string().optional(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
  referenceNumber: z.string().optional(),
  purchaseOrderNumber: z.string().optional(),
  deliveryNote: z.string().optional(),
  qrCode: z.string().optional(),
  digitalSignature: z.string().optional(),
  metadata: z.record(z.any()).optional(),
  
  // Backwards compatibility
  supplier: SupplierSchema.optional(),
  customer: CustomerSchema.optional(),
  billingParty: PartySchema.optional(),
  shippingParty: PartySchema.optional(),
  lineItems: z.array(LineItemSchema).optional()
}).refine(
  (data) => {
    if (data.dueDate) {
      return data.dueDate >= data.issueDate;
    }
    return true;
  },
  {
    message: 'Due date must be after or equal to issue date',
    path: ['dueDate']
  }
);

// Input Schemas (for API input validation)
export const LineItemInputSchema = z.object({
  description: z.string().min(1),
  hsnCode: z.string().optional(),
  productCode: z.string().optional(),
  serviceCode: z.string().optional(),
  quantity: z.number().positive(),
  unitPrice: z.union([z.number(), z.string()]),
  unitOfMeasure: z.string().min(1),
  discount: z.union([z.number(), z.string()]).optional(),
  discountRate: z.number().min(0).max(100).optional(),
  taxRate: z.number().min(0).max(100).optional(),
  exemptionReason: z.string().optional(),
  notes: z.string().optional()
});

export const InvoiceInputSchema = z.object({
  invoiceNumber: z.string().min(1),
  invoiceType: z.enum([
    INVOICE_TYPES.CREDIT_NOTE,
    INVOICE_TYPES.COMMERCIAL_INVOICE,
    INVOICE_TYPES.DEBIT_NOTE,
    INVOICE_TYPES.SELF_BILLED_INVOICE,
    INVOICE_TYPES.FACTORED_INVOICE,
    INVOICE_TYPES.STATEMENT_OF_ACCOUNT,
    INVOICE_TYPES.PURCHASE_ORDER,
    INVOICE_TYPES.PROFORMA_INVOICE,
    INVOICE_TYPES.CONSIGNMENT_INVOICE,
    INVOICE_TYPES.SELF_BILLED_CREDIT_NOTE,
    INVOICE_TYPES.SELF_BILLED_INVOICE_ALT,
    INVOICE_TYPES.CREDIT_NOTE_REQUEST,
    INVOICE_TYPES.INVOICE_REQUEST,
    INVOICE_TYPES.FINAL_SETTLEMENT,
    INVOICE_TYPES.BILL_OF_LADING,
    INVOICE_TYPES.WAYBILL,
    INVOICE_TYPES.SHIPPING_INSTRUCTIONS,
    INVOICE_TYPES.CERTIFICATE_OF_ORIGIN,
    INVOICE_TYPES.CUSTOMS_DECLARATION,
    INVOICE_TYPES.PACKING_LIST
  ] as const).optional(),
  issueDate: z.union([z.date(), z.string()]).optional(),
  dueDate: z.union([z.date(), z.string()]).optional(),
  supplier: SupplierSchema,
  customer: CustomerSchema,
  billingParty: PartySchema.optional(),
  shippingParty: PartySchema.optional(),
  currency: z.string().optional(),
  exchangeRate: z.union([z.number(), z.string()]).optional(),
  paymentTerms: z.string().optional(),
  paymentMethod: z.string().optional(),
  notes: z.string().optional(),
  referenceNumber: z.string().optional(),
  purchaseOrderNumber: z.string().optional(),
  deliveryNote: z.string().optional(),
  metadata: z.record(z.any()).optional()
});