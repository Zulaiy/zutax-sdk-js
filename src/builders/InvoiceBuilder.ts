import Decimal from 'decimal.js';
import { randomUUID } from 'crypto';
import { 
  Invoice, 
  InvoiceInput, 
  DocumentReference, 
  InvoiceDeliveryPeriod, 
  PaymentMeans, 
  AllowanceCharge, 
  TaxTotal, 
  LegalMonetaryTotal 
} from '../models/invoice.js';
import { Supplier, Customer, Party } from '../models/party.js';
import { LineItem, Tax } from '../models/lineItem.js';
import { LineItemBuilder } from './LineItemBuilder.js';
import { DEFAULT_CONFIG, INVOICE_TYPES, InvoiceTypeCode } from '../config/constants.js';
import { config, BusinessContext } from '../config/index.js';

export class InvoiceBuilder {
  private invoice: Partial<Invoice> = {};

  constructor(private businessContext?: BusinessContext) {
    this.initializeInvoice();
  }

  setInvoiceNumber(invoiceNumber: string): InvoiceBuilder {
    this.invoice.invoiceNumber = invoiceNumber;
    return this;
  }

  setBusinessContext(context: BusinessContext): InvoiceBuilder {
    this.businessContext = { ...this.businessContext, ...context };
    return this;
  }

  getBusinessContext(): BusinessContext {
    return this.businessContext || config.getBusinessContext();
  }

  // FIRS-specific field setters
  setBusinessId(businessId: string): InvoiceBuilder {
    this.invoice.business_id = businessId;
    return this;
  }

  setIRN(irn: string): InvoiceBuilder {
    this.invoice.irn = irn;
    return this;
  }

  setDocumentCurrencyCode(currencyCode: string): InvoiceBuilder {
    this.invoice.document_currency_code = currencyCode;
    return this;
  }

  setTaxCurrencyCode(currencyCode: string): InvoiceBuilder {
    this.invoice.tax_currency_code = currencyCode;
    return this;
  }

  setIssueTime(time: string): InvoiceBuilder {
    this.invoice.issue_time = time;
    return this;
  }

  setTaxPointDate(date: string): InvoiceBuilder {
    this.invoice.tax_point_date = date;
    return this;
  }

  setPaymentStatus(status: string): InvoiceBuilder {
    this.invoice.payment_status = status;
    return this;
  }

  setNote(note: string): InvoiceBuilder {
    this.invoice.note = note;
    return this;
  }

  setAccountingCost(cost: string): InvoiceBuilder {
    this.invoice.accounting_cost = cost;
    return this;
  }

  setBuyerReference(reference: string): InvoiceBuilder {
    this.invoice.buyer_reference = reference;
    return this;
  }

  setOrderReference(reference: string): InvoiceBuilder {
    this.invoice.order_reference = reference;
    return this;
  }

  setActualDeliveryDate(date: string): InvoiceBuilder {
    this.invoice.actual_delivery_date = date;
    return this;
  }

  setInvoiceDeliveryPeriod(period: InvoiceDeliveryPeriod): InvoiceBuilder {
    this.invoice.invoice_delivery_period = period;
    return this;
  }

  setPaymentTermsNote(note: string): InvoiceBuilder {
    this.invoice.payment_terms_note = note;
    return this;
  }

  setLegalMonetaryTotal(total: LegalMonetaryTotal): InvoiceBuilder {
    this.invoice.legal_monetary_total = total;
    return this;
  }

  // Methods for array fields
  addBillingReference(reference: DocumentReference): InvoiceBuilder {
    if (!this.invoice.billing_reference) {
      this.invoice.billing_reference = [];
    }
    this.invoice.billing_reference.push(reference);
    return this;
  }

  setDispatchDocumentReference(reference: DocumentReference): InvoiceBuilder {
    this.invoice.dispatch_document_reference = reference;
    return this;
  }

  setReceiptDocumentReference(reference: DocumentReference): InvoiceBuilder {
    this.invoice.receipt_document_reference = reference;
    return this;
  }

  setOriginatorDocumentReference(reference: DocumentReference): InvoiceBuilder {
    this.invoice.originator_document_reference = reference;
    return this;
  }

  setContractDocumentReference(reference: DocumentReference): InvoiceBuilder {
    this.invoice.contract_document_reference = reference;
    return this;
  }

  addAdditionalDocumentReference(reference: DocumentReference): InvoiceBuilder {
    if (!this.invoice.additional_document_reference) {
      this.invoice.additional_document_reference = [];
    }
    this.invoice.additional_document_reference.push(reference);
    return this;
  }

  addPaymentMeans(means: PaymentMeans): InvoiceBuilder {
    if (!this.invoice.payment_means) {
      this.invoice.payment_means = [];
    }
    this.invoice.payment_means.push(means);
    return this;
  }

  addAllowanceCharge(charge: AllowanceCharge): InvoiceBuilder {
    if (!this.invoice.allowance_charge) {
      this.invoice.allowance_charge = [];
    }
    this.invoice.allowance_charge.push(charge);
    return this;
  }

  addTaxTotal(taxTotal: TaxTotal): InvoiceBuilder {
    if (!this.invoice.tax_total) {
      this.invoice.tax_total = [];
    }
    this.invoice.tax_total.push(taxTotal);
    return this;
  }

  // Party setters using FIRS field names
  setAccountingSupplierParty(supplier: Supplier): InvoiceBuilder {
    this.invoice.accounting_supplier_party = supplier;
    return this;
  }

  setAccountingCustomerParty(customer: Customer): InvoiceBuilder {
    this.invoice.accounting_customer_party = customer;
    return this;
  }

  setPayeeParty(party: Party): InvoiceBuilder {
    this.invoice.payee_party = party;
    return this;
  }

  setBillParty(party: Party): InvoiceBuilder {
    this.invoice.bill_party = party;
    return this;
  }

  setShipParty(party: Party): InvoiceBuilder {
    this.invoice.ship_party = party;
    return this;
  }

  setTaxRepresentativeParty(party: Party): InvoiceBuilder {
    this.invoice.tax_representative_party = party;
    return this;
  }

  setInvoiceType(type: InvoiceTypeCode): InvoiceBuilder {
    this.invoice.invoiceType = type;
    return this;
  }

  setIssueDate(date: Date | string): InvoiceBuilder {
    this.invoice.issueDate = typeof date === 'string' ? new Date(date) : date;
    return this;
  }

  setDueDate(date: Date | string): InvoiceBuilder {
    this.invoice.dueDate = typeof date === 'string' ? new Date(date) : date;
    return this;
  }

  setSupplier(supplier: Supplier): InvoiceBuilder {
    this.invoice.accounting_supplier_party = supplier;
    return this;
  }

  setSupplierFromContext(): InvoiceBuilder {
    const context = this.getBusinessContext();
    if (context.defaultSupplier) {
      this.invoice.accounting_supplier_party = context.defaultSupplier;
    }
    return this;
  }

  setCustomer(customer: Customer): InvoiceBuilder {
    this.invoice.accounting_customer_party = customer;
    return this;
  }

  setBillingParty(party: Party): InvoiceBuilder {
    this.invoice.bill_party = party;
    return this;
  }

  setShippingParty(party: Party): InvoiceBuilder {
    this.invoice.ship_party = party;
    return this;
  }

  setCurrency(currency: string): InvoiceBuilder {
    this.invoice.document_currency_code = currency;
    if (!this.invoice.tax_currency_code) {
      this.invoice.tax_currency_code = currency;
    }
    return this;
  }

  setPaymentTerms(terms: string): InvoiceBuilder {
    this.invoice.payment_terms_note = terms;
    return this;
  }

  setPaymentMethod(method: string): InvoiceBuilder {
    if (!this.invoice.payment_means) {
      this.invoice.payment_means = [];
    }
    // This is a simplification. Real implementation might need more details.
    this.invoice.payment_means.push({ payment_means_code: method, payment_due_date: '' });
    return this;
  }

  setNotes(notes: string): InvoiceBuilder {
    this.invoice.note = notes;
    return this;
  }

  setReferenceNumber(reference: string): InvoiceBuilder {
    // Assuming this maps to buyer_reference for backward compatibility.
    this.invoice.buyer_reference = reference;
    return this;
  }

  setPurchaseOrderNumber(poNumber: string): InvoiceBuilder {
    this.invoice.order_reference = poNumber;
    return this;
  }

  setDeliveryNote(deliveryNote: string): InvoiceBuilder {
    if (!this.invoice.dispatch_document_reference) {
      this.invoice.dispatch_document_reference = { irn: deliveryNote, issue_date: '' };
    }
    return this;
  }

  addMetadata(key: string, value: any): InvoiceBuilder {
    if (!this.invoice.metadata) {
      this.invoice.metadata = {};
    }
    this.invoice.metadata[key] = value;
    return this;
  }

  addMetadataFromContext(): InvoiceBuilder {
    const context = this.getBusinessContext();
    if (context.customFields) {
      if (!this.invoice.metadata) {
        this.invoice.metadata = {};
      }
      this.invoice.metadata = {
        ...this.invoice.metadata,
        ...context.customFields
      };
    }
    return this;
  }

  addLineItem(item: LineItem): this {
    if (!this.invoice.invoice_line) {
      this.invoice.invoice_line = [];
    }
    this.invoice.invoice_line.push(item);
    return this;
  }

  addSimpleLineItem(
    description: string,
    quantity: number,
    unitPrice: number | string,
    taxRate?: number
  ): InvoiceBuilder {
    const lineItem = LineItemBuilder.createSimple(description, quantity, unitPrice, taxRate);
    this.addLineItem(lineItem);
    return this;
  }

  setQRCode(qrCode: string): InvoiceBuilder {
    this.invoice.qrCode = qrCode;
    return this;
  }

  setDigitalSignature(signature: string): InvoiceBuilder {
    this.invoice.digitalSignature = signature;
    return this;
  }

  fromInput(input: InvoiceInput): InvoiceBuilder {
    this.setInvoiceNumber(input.invoiceNumber);

    if (input.invoiceType) this.setInvoiceType(input.invoiceType);
    if (input.issueDate) this.setIssueDate(input.issueDate);
    if (input.dueDate) this.setDueDate(input.dueDate);

    this.setAccountingSupplierParty(input.accounting_supplier_party);
    this.setAccountingCustomerParty(input.accounting_customer_party);

    if (input.document_currency_code) this.setDocumentCurrencyCode(input.document_currency_code);
    if (input.tax_currency_code) this.setTaxCurrencyCode(input.tax_currency_code);
    if (input.note) this.setNote(input.note);
    if (input.metadata) this.invoice.metadata = input.metadata;

    input.invoice_line.forEach(item => this.addLineItem(item));

    return this;
  }

  private initializeInvoice(): void {
    this.invoice = {
      invoice_line: [],
    };
  }

  private calculateTotals(): void {
    const lineItems = this.invoice.invoice_line || [];
    const lineExtensionAmount = lineItems.reduce(
      (sum, item) => sum.plus(item.line_extension_amount || 0),
      new Decimal(0)
    );

    const taxExclusiveAmount = lineExtensionAmount;

    const totalTax = lineItems.reduce((sum, item) => {
      const taxTotalForItem = (item.taxes || []).reduce(
        (taxSum: Decimal, tax: Tax) => taxSum.plus(tax.amount),
        new Decimal(0)
      );
      return sum.plus(taxTotalForItem);
    }, new Decimal(0));

    const taxInclusiveAmount = taxExclusiveAmount.plus(totalTax);
    const payableAmount = taxInclusiveAmount;

    this.invoice.legal_monetary_total = {
      line_extension_amount: lineExtensionAmount.toNumber(),
      tax_exclusive_amount: taxExclusiveAmount.toNumber(),
      tax_inclusive_amount: taxInclusiveAmount.toNumber(),
      payable_amount: payableAmount.toNumber(),
    };
  }

  build(): Invoice {
    // Validate required fields
    if (!this.invoice.invoiceNumber) {
      throw new Error('Invoice number is required');
    }
    
    if (!this.invoice.accounting_supplier_party) {
      throw new Error('Supplier is required.');
    }
    if (!this.invoice.accounting_customer_party) {
      throw new Error('Customer is required.');
    }

    if ((this.invoice.invoice_line || []).length === 0) {
      throw new Error('At least one line item is required');
    }

    this.calculateTotals();

    // Build the complete invoice with FIRS compliance
    const businessContext = this.getBusinessContext();
    
    const invoice: Invoice = {
      business_id: this.invoice.business_id || businessContext.businessId || '',
      irn: this.invoice.irn || '',
      invoiceNumber: this.invoice.invoiceNumber,
      invoiceType: this.invoice.invoiceType!,
      issueDate: this.invoice.issueDate!,
      document_currency_code: this.invoice.document_currency_code || 'NGN',
      tax_currency_code: this.invoice.tax_currency_code || 'NGN',
      accounting_supplier_party: this.invoice.accounting_supplier_party!,
      accounting_customer_party: this.invoice.accounting_customer_party!,
      invoice_line: this.invoice.invoice_line!,
      legal_monetary_total: this.invoice.legal_monetary_total!,
    };

    // Conditionally add optional fields
    if (this.invoice.payee_party) invoice.payee_party = this.invoice.payee_party;
    if (this.invoice.bill_party) invoice.bill_party = this.invoice.bill_party;
    if (this.invoice.ship_party) invoice.ship_party = this.invoice.ship_party;
    if (this.invoice.tax_representative_party) invoice.tax_representative_party = this.invoice.tax_representative_party;
    if (this.invoice.dueDate) invoice.dueDate = this.invoice.dueDate;
    if (this.invoice.issue_time) invoice.issue_time = this.invoice.issue_time;
    if (this.invoice.tax_point_date) invoice.tax_point_date = this.invoice.tax_point_date;
    if (this.invoice.actual_delivery_date) invoice.actual_delivery_date = this.invoice.actual_delivery_date;
    if (this.invoice.payment_status) invoice.payment_status = this.invoice.payment_status;
    if (this.invoice.note) invoice.note = this.invoice.note;
    if (this.invoice.accounting_cost) invoice.accounting_cost = this.invoice.accounting_cost;
    if (this.invoice.buyer_reference) invoice.buyer_reference = this.invoice.buyer_reference;
    if (this.invoice.order_reference) invoice.order_reference = this.invoice.order_reference;
    if (this.invoice.invoice_delivery_period) invoice.invoice_delivery_period = this.invoice.invoice_delivery_period;
    if (this.invoice.billing_reference) invoice.billing_reference = this.invoice.billing_reference;
    if (this.invoice.dispatch_document_reference) invoice.dispatch_document_reference = this.invoice.dispatch_document_reference;
    if (this.invoice.receipt_document_reference) invoice.receipt_document_reference = this.invoice.receipt_document_reference;
    if (this.invoice.originator_document_reference) invoice.originator_document_reference = this.invoice.originator_document_reference;
    if (this.invoice.contract_document_reference) invoice.contract_document_reference = this.invoice.contract_document_reference;
    if (this.invoice.additional_document_reference) invoice.additional_document_reference = this.invoice.additional_document_reference;
    if (this.invoice.payment_means) invoice.payment_means = this.invoice.payment_means;
    if (this.invoice.payment_terms_note) invoice.payment_terms_note = this.invoice.payment_terms_note;
    if (this.invoice.allowance_charge) invoice.allowance_charge = this.invoice.allowance_charge;
    if (this.invoice.tax_total) invoice.tax_total = this.invoice.tax_total;
    if (this.invoice.qrCode) invoice.qrCode = this.invoice.qrCode;
    if (this.invoice.digitalSignature) invoice.digitalSignature = this.invoice.digitalSignature;
    if (this.invoice.metadata) invoice.metadata = this.invoice.metadata;

    return invoice;
  }

  static createSimpleInvoice(
    invoiceNumber: string,
    supplier: Supplier,
    customer: Customer,
    lineItems: LineItem[],
    businessContext?: BusinessContext
  ): Invoice {
    const builder = new InvoiceBuilder(businessContext)
      .setInvoiceNumber(invoiceNumber)
      .setSupplier(supplier)
      .setCustomer(customer);

    // Add metadata from context if available
    if (businessContext) {
      builder.addMetadataFromContext();
    }

    lineItems.forEach(item => builder.addLineItem(item));

    return builder.build();
  }

  static createCreditNote(
    creditNoteNumber: string,
    originalInvoiceNumber: string,
    supplier: Supplier,
    customer: Customer,
    lineItems: LineItem[],
    businessContext?: BusinessContext
  ): Invoice {
    const builder = new InvoiceBuilder(businessContext)
      .setInvoiceNumber(creditNoteNumber)
      .setInvoiceType(INVOICE_TYPES.CREDIT_NOTE)
      .setReferenceNumber(originalInvoiceNumber)
      .setSupplier(supplier)
      .setCustomer(customer);

    if (businessContext) {
      builder.addMetadataFromContext();
    }

    lineItems.forEach(item => builder.addLineItem(item));

    return builder.build();
  }
}