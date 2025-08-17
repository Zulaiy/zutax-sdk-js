import Decimal from 'decimal.js';

export interface Tax {
  category: 'VAT' | 'EXCISE' | 'CUSTOMS' | 'OTHER';
  rate: number;
  amount: Decimal;
  exemptionReason?: string;
  exemptionCode?: string;
}

export interface LineItem {
  // FIRS-compliant fields
  hsn_code?: string;
  product_category?: string;
  discount_rate?: number;
  discount_amount?: number;
  fee_rate?: number;
  fee_amount?: number;
  invoiced_quantity: number;
  line_extension_amount?: number;
  item: {
    name: string;
    description: string;
    sellers_item_identification?: string;
  };
  price: {
    price_amount: number;
    base_quantity?: number;
    price_unit?: string;
  };
  
  // Legacy compatibility fields
  id?: string;
  description?: string;
  hsnCode?: string;
  productCode?: string;
  serviceCode?: string;
  quantity?: number;
  unitPrice?: Decimal;
  unitOfMeasure?: string;
  discount?: Decimal;
  discountRate?: number;
  taxes?: Tax[];
  totalTax?: Decimal;
  lineTotal?: Decimal;
  netAmount?: Decimal;
  notes?: string;
}