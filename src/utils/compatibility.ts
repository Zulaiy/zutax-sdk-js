import { Invoice } from '../models/invoice.js';
import Decimal from 'decimal.js';

/**
 * Gets total amount from invoice
 */
export function getTotalAmount(invoice: Invoice): Decimal {
  return new Decimal(invoice.legal_monetary_total?.payable_amount || 0);
}

/**
 * Gets supplier from invoice
 */
export function getSupplier(invoice: Invoice) {
  return invoice.accounting_supplier_party;
}

/**
 * Gets customer from invoice
 */
export function getCustomer(invoice: Invoice) {
  return invoice.accounting_customer_party;
}