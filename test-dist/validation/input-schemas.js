"use strict";
/**
 * Zod validation schemas for FIRS invoice input validation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.InvoiceInputSchema = exports.LegalMonetaryTotalSchema = exports.InvoiceDeliveryPeriodSchema = exports.DocumentReferenceSchema = exports.PaymentMeansSchema = exports.AllowanceChargeSchema = exports.TaxTotalSchema = exports.TaxSubtotalSchema = exports.TaxCategorySchema = exports.LineItemSchema = exports.BusinessContextSchema = exports.PartySchema = exports.PartyAddressSchema = void 0;
exports.validateInvoiceInput = validateInvoiceInput;
const zod_1 = require("zod");
const constants_1 = require("../config/constants");
// === ADDRESS SCHEMAS ===
exports.PartyAddressSchema = zod_1.z.object({
    street_name: zod_1.z.string()
        .min(1, 'Street name is required')
        .max(255, 'Street name too long'),
    city_name: zod_1.z.string()
        .min(1, 'City name is required')
        .max(100, 'City name too long'),
    postal_zone: zod_1.z.string()
        .regex(/^\d{6}$/, 'Postal code must be 6 digits')
        .optional(),
    lga: zod_1.z.string()
        .max(50, 'LGA name too long')
        .optional(),
    state: zod_1.z.string()
        .max(50, 'State name too long')
        .optional(),
    country: zod_1.z.string()
        .length(2, 'Country must be 2-letter ISO code')
        .default('NG')
});
// === PARTY SCHEMAS ===
exports.PartySchema = zod_1.z.object({
    party_name: zod_1.z.string()
        .min(1, 'Party name is required')
        .max(255, 'Party name too long'),
    tin: zod_1.z.string()
        .regex(/^\d{8,14}$/, 'TIN must be 8-14 digits')
        .min(1, 'TIN is required'),
    email: zod_1.z.string()
        .email('Invalid email format')
        .max(255, 'Email too long'),
    telephone: zod_1.z.string()
        .regex(/^\+?[\d\s\-\(\)]{7,20}$/, 'Invalid phone number format')
        .optional(),
    business_description: zod_1.z.string()
        .max(500, 'Business description too long')
        .optional(),
    postal_address: exports.PartyAddressSchema
});
// === BUSINESS CONTEXT SCHEMA ===
exports.BusinessContextSchema = zod_1.z.object({
    businessId: zod_1.z.string().uuid('Business ID must be a valid UUID'),
    serviceId: zod_1.z.string().optional(),
    businessName: zod_1.z.string().optional(),
    paymentBaseUrl: zod_1.z.string().url('Payment base URL must be valid').optional(),
    customFields: zod_1.z.record(zod_1.z.any()).optional()
});
// === LINE ITEM SCHEMAS ===
exports.LineItemSchema = zod_1.z.object({
    hsn_code: zod_1.z.string()
        .regex(/^\d{4,8}$/, 'HSN code must be 4-8 digits')
        .optional(),
    product_category: zod_1.z.enum(['GOODS', 'SERVICES', 'MIXED']).optional(),
    discount_rate: zod_1.z.number().min(0).max(100, 'Discount rate must be between 0 and 100').optional(),
    discount_amount: zod_1.z.number().min(0, 'Discount amount cannot be negative').optional(),
    fee_rate: zod_1.z.number().min(0, 'Fee rate cannot be negative').optional(),
    fee_amount: zod_1.z.number().min(0, 'Fee amount cannot be negative').optional(),
    invoiced_quantity: zod_1.z.number().positive('Quantity must be positive'),
    line_extension_amount: zod_1.z.number().min(0, 'Line extension amount cannot be negative').optional(),
    item: zod_1.z.object({
        name: zod_1.z.string().min(1, 'Item name is required').max(255, 'Item name too long'),
        description: zod_1.z.string().min(1, 'Item description is required').max(1000, 'Item description too long'),
        sellers_item_identification: zod_1.z.string().max(50, 'Item identification too long').optional()
    }),
    price: zod_1.z.object({
        price_amount: zod_1.z.number().min(0, 'Price amount cannot be negative'),
        base_quantity: zod_1.z.number().positive('Base quantity must be positive').optional().default(1),
        price_unit: zod_1.z.string().max(10, 'Price unit too long').optional().default('PIECE')
    })
});
// === TAX CATEGORY SCHEMA ===
exports.TaxCategorySchema = zod_1.z.object({
    id: zod_1.z.string().refine(constants_1.isValidTaxCategoryCode, 'Invalid tax category code'),
    percent: zod_1.z.number().min(0).max(100, 'Tax percentage must be between 0 and 100')
});
exports.TaxSubtotalSchema = zod_1.z.object({
    taxable_amount: zod_1.z.number().min(0, 'Taxable amount cannot be negative'),
    tax_amount: zod_1.z.number().min(0, 'Tax amount cannot be negative'),
    tax_category: exports.TaxCategorySchema
});
exports.TaxTotalSchema = zod_1.z.object({
    tax_amount: zod_1.z.number().min(0, 'Tax amount cannot be negative'),
    tax_subtotal: zod_1.z.array(exports.TaxSubtotalSchema)
});
// === ALLOWANCE/CHARGE SCHEMA ===
exports.AllowanceChargeSchema = zod_1.z.object({
    charge_indicator: zod_1.z.boolean(),
    amount: zod_1.z.number().min(0, 'Amount cannot be negative')
});
// === PAYMENT SCHEMAS ===
exports.PaymentMeansSchema = zod_1.z.object({
    payment_means_code: zod_1.z.string().min(1, 'Payment means code is required'),
    payment_due_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Payment due date must be in YYYY-MM-DD format')
});
// === DOCUMENT REFERENCE SCHEMAS ===
exports.DocumentReferenceSchema = zod_1.z.object({
    irn: zod_1.z.string().min(1, 'IRN is required'),
    issue_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Issue date must be in YYYY-MM-DD format')
});
exports.InvoiceDeliveryPeriodSchema = zod_1.z.object({
    start_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be in YYYY-MM-DD format'),
    end_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be in YYYY-MM-DD format')
});
// === LEGAL MONETARY TOTAL SCHEMA ===
exports.LegalMonetaryTotalSchema = zod_1.z.object({
    line_extension_amount: zod_1.z.number().min(0, 'Line extension amount cannot be negative'),
    tax_exclusive_amount: zod_1.z.number().min(0, 'Tax exclusive amount cannot be negative'),
    tax_inclusive_amount: zod_1.z.number().min(0, 'Tax inclusive amount cannot be negative'),
    payable_amount: zod_1.z.number().min(0, 'Payable amount cannot be negative')
});
// === INVOICE INPUT SCHEMA ===
exports.InvoiceInputSchema = zod_1.z.object({
    business_id: zod_1.z.string().uuid('Business ID must be a valid UUID'),
    invoiceNumber: zod_1.z.string()
        .min(1, 'Invoice number is required')
        .max(50, 'Invoice number too long')
        .regex(/^[A-Z0-9\-_\/]+$/, 'Invoice number can only contain alphanumeric characters, hyphens, underscores, and forward slashes'),
    invoiceType: zod_1.z.string().refine(constants_1.isValidInvoiceTypeCode, {
        message: 'Invalid invoice type code. Must be one of: 380, 381, 384, 385, 386, 388, 389, 390, 392, 393, 394, 395, 396, 397, 399, 400, 402, 404, 406, 408'
    }),
    issueDate: zod_1.z.union([zod_1.z.date(), zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Issue date must be in YYYY-MM-DD format')]),
    dueDate: zod_1.z.union([zod_1.z.date(), zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Due date must be in YYYY-MM-DD format')]).optional(),
    document_currency_code: zod_1.z.string()
        .length(3, 'Currency code must be 3 characters')
        .regex(/^[A-Z]{3}$/, 'Currency code must be uppercase letters')
        .default('NGN'),
    tax_currency_code: zod_1.z.string()
        .length(3, 'Currency code must be 3 characters')
        .regex(/^[A-Z]{3}$/, 'Currency code must be uppercase letters')
        .default('NGN'),
    // Optional date/time fields
    issue_time: zod_1.z.string().regex(/^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/, 'Time must be in HH:MM:SS format').optional(),
    tax_point_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tax point date must be in YYYY-MM-DD format').optional(),
    actual_delivery_date: zod_1.z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Actual delivery date must be in YYYY-MM-DD format').optional(),
    // Status and notes
    payment_status: zod_1.z.string().optional().default('PENDING'),
    note: zod_1.z.string().optional(),
    payment_terms_note: zod_1.z.string().optional(),
    // Reference fields
    accounting_cost: zod_1.z.string().optional(),
    buyer_reference: zod_1.z.string().optional(),
    order_reference: zod_1.z.string().optional(),
    // Delivery period
    invoice_delivery_period: exports.InvoiceDeliveryPeriodSchema.optional(),
    // Document references
    billing_reference: zod_1.z.array(exports.DocumentReferenceSchema).optional(),
    dispatch_document_reference: exports.DocumentReferenceSchema.optional(),
    receipt_document_reference: exports.DocumentReferenceSchema.optional(),
    originator_document_reference: exports.DocumentReferenceSchema.optional(),
    contract_document_reference: exports.DocumentReferenceSchema.optional(),
    additional_document_reference: zod_1.z.array(exports.DocumentReferenceSchema).optional(),
    // Parties (required)
    accounting_supplier_party: exports.PartySchema,
    accounting_customer_party: exports.PartySchema,
    payee_party: exports.PartySchema.optional(),
    bill_party: exports.PartySchema.optional(),
    ship_party: exports.PartySchema.optional(),
    tax_representative_party: exports.PartySchema.optional(),
    // Payment means
    payment_means: zod_1.z.array(exports.PaymentMeansSchema).optional(),
    // Allowances/charges
    allowance_charge: zod_1.z.array(exports.AllowanceChargeSchema).optional(),
    // Tax totals
    tax_total: zod_1.z.array(exports.TaxTotalSchema).optional(),
    // Legal monetary total (auto-calculated if not provided)
    legal_monetary_total: exports.LegalMonetaryTotalSchema.optional(),
    // Line items (required)
    invoice_line: zod_1.z.array(exports.LineItemSchema).min(1, 'At least one line item is required'),
    // Metadata
    metadata: zod_1.z.record(zod_1.z.any()).optional()
}).refine((data) => {
    // Ensure due date is not before issue date
    if (data.dueDate && data.issueDate) {
        const issueDate = typeof data.issueDate === 'string' ? new Date(data.issueDate) : data.issueDate;
        const dueDate = typeof data.dueDate === 'string' ? new Date(data.dueDate) : data.dueDate;
        return dueDate >= issueDate;
    }
    return true;
}, {
    message: 'Due date cannot be before issue date',
    path: ['dueDate']
}).refine((data) => {
    // Ensure tax currency matches document currency for NGN
    if (data.document_currency_code === 'NGN') {
        return data.tax_currency_code === 'NGN';
    }
    return true;
}, {
    message: 'Tax currency must match document currency for NGN transactions',
    path: ['tax_currency_code']
}).refine((data) => {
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
}, {
    message: 'Line extension amount must equal (quantity × price) - discount',
    path: ['invoice_line']
});
// === VALIDATION UTILITIES ===
function validateInvoiceInput(data) {
    try {
        const validated = exports.InvoiceInputSchema.parse(data);
        return { success: true, data: validated };
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return { success: false, errors: error };
        }
        throw error;
    }
}
