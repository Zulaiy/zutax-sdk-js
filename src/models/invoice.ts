import { Supplier, Customer, Party } from './party';
import { LineItem } from './lineItem';
import { InvoiceTypeCode, TaxCategoryCode } from '../config/constants';

// FIRS-specific interfaces for complete schema support

export interface DocumentReference {
  irn: string;
  issue_date: string; // YYYY-MM-DD format
}

export interface InvoiceDeliveryPeriod {
  start_date: string; // YYYY-MM-DD format
  end_date: string;   // YYYY-MM-DD format
}

export interface PaymentMeans {
  payment_means_code: string;
  payment_due_date: string; // YYYY-MM-DD format
}

export interface AllowanceCharge {
  charge_indicator: boolean; // true = charge, false = allowance/discount
  amount: number;
}

export interface TaxCategory {
  id: TaxCategoryCode;
  percent: number;
}

export interface TaxSubtotal {
  taxable_amount: number;
  tax_amount: number;
  tax_category: TaxCategory;
}

export interface TaxTotal {
  tax_amount: number;
  tax_subtotal: TaxSubtotal[];
}

export interface LegalMonetaryTotal {
  line_extension_amount: number;
  tax_exclusive_amount: number;
  tax_inclusive_amount: number;
  payable_amount: number;
}

export interface Invoice {
  // Core identification fields (mandatory)
  business_id: string;
  irn: string;
  invoiceNumber: string;
  invoiceType: InvoiceTypeCode;
  issueDate: Date;
  
  // Currency fields (mandatory)
  document_currency_code: string;
  tax_currency_code: string;
  
  // Party information (mandatory supplier, optional others)
  accounting_supplier_party: Supplier;
  accounting_customer_party?: Customer;
  payee_party?: Party;
  bill_party?: Party;
  ship_party?: Party;
  tax_representative_party?: Party;
  
  // Line items and totals (mandatory)
  invoice_line: LineItem[];
  legal_monetary_total: LegalMonetaryTotal;
  
  // Optional date/time fields
  dueDate?: Date;
  issue_time?: string; // HH:MM:SS format
  tax_point_date?: string; // YYYY-MM-DD format
  actual_delivery_date?: string; // YYYY-MM-DD format
  
  // Optional status and notes
  payment_status?: string; // defaults to "PENDING"
  note?: string;
  
  // Optional reference fields
  accounting_cost?: string;
  buyer_reference?: string;
  order_reference?: string;
  
  // Optional delivery period
  invoice_delivery_period?: InvoiceDeliveryPeriod;
  
  // Optional document references
  billing_reference?: DocumentReference[];
  dispatch_document_reference?: DocumentReference;
  receipt_document_reference?: DocumentReference;
  originator_document_reference?: DocumentReference;
  contract_document_reference?: DocumentReference;
  additional_document_reference?: DocumentReference[];
  
  // Optional payment and terms
  payment_means?: PaymentMeans[];
  payment_terms_note?: string;
  
  // Optional charges and taxes
  allowance_charge?: AllowanceCharge[];
  tax_total?: TaxTotal[];
  
  // Processing metadata (optional)
  qrCode?: string;
  digitalSignature?: string;
  metadata?: Record<string, any>;
}

export interface InvoiceInput {
  business_id: string;
  invoiceNumber: string;
  invoiceType: InvoiceTypeCode;
  issueDate: Date | string;
  dueDate?: Date | string;
  document_currency_code?: string;
  tax_currency_code?: string;
  accounting_supplier_party: Supplier;
  accounting_customer_party: Customer;
  invoice_line: LineItem[];
  note?: string;
  payment_status?: string;
  metadata?: Record<string, any>;
}

export interface InvoiceValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  invoice?: Invoice;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}