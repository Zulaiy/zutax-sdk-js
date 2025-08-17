import Decimal from 'decimal.js';
import { LineItem, Tax } from '../models/lineItem.js';
import { DEFAULT_CONFIG } from '../config/constants.js';
import { randomUUID } from 'crypto';

export class LineItemBuilder {
  private lineItem: Partial<LineItem>;
  private taxRate: number;
  private exemptionReason?: string;
  private exemptionCode?: string;

  constructor() {
    this.lineItem = {
      id: randomUUID(),
      taxes: [],
      unitOfMeasure: 'UNIT'
    };
    this.taxRate = DEFAULT_CONFIG.DEFAULT_TAX_RATE;
  }

  setId(id: string): LineItemBuilder {
    this.lineItem.id = id;
    return this;
  }

  setDescription(description: string): LineItemBuilder {
    this.lineItem.description = description;
    return this;
  }

  setHSNCode(hsnCode: string): LineItemBuilder {
    this.lineItem.hsnCode = hsnCode;
    return this;
  }

  setProductCode(productCode: string): LineItemBuilder {
    this.lineItem.productCode = productCode;
    return this;
  }

  setServiceCode(serviceCode: string): LineItemBuilder {
    this.lineItem.serviceCode = serviceCode;
    return this;
  }

  setQuantity(quantity: number): LineItemBuilder {
    this.lineItem.quantity = quantity;
    return this;
  }

  setUnitPrice(unitPrice: number | string | Decimal): LineItemBuilder {
    this.lineItem.unitPrice = new Decimal(unitPrice);
    return this;
  }

  setUnitOfMeasure(unit: string): LineItemBuilder {
    this.lineItem.unitOfMeasure = unit;
    return this;
  }

  setDiscount(discount: number | string | Decimal): LineItemBuilder {
    this.lineItem.discount = new Decimal(discount);
    return this;
  }

  setDiscountRate(rate: number): LineItemBuilder {
    this.lineItem.discountRate = rate;
    return this;
  }

  setTaxRate(rate: number): LineItemBuilder {
    this.taxRate = rate;
    return this;
  }

  setTaxExemption(reason: string, code?: string): LineItemBuilder {
    this.exemptionReason = reason;
    if (code) {
        this.exemptionCode = code;
    }
    this.taxRate = 0;
    return this;
  }

  addCustomTax(tax: Tax): LineItemBuilder {
    if (!this.lineItem.taxes) {
      this.lineItem.taxes = [];
    }
    this.lineItem.taxes.push(tax);
    return this;
  }

  setNotes(notes: string): LineItemBuilder {
    this.lineItem.notes = notes;
    return this;
  }


  private calculateTotals(): void {
    if (!this.lineItem.quantity || !this.lineItem.unitPrice) {
      throw new Error('Quantity and unit price are required to calculate totals');
    }

    const quantity = new Decimal(this.lineItem.quantity);
    const unitPrice = this.lineItem.unitPrice;
    
    // Calculate line total before discount
    let lineTotal = quantity.times(unitPrice);
    
    // Apply discount
    let discountAmount = new Decimal(0);
    if (this.lineItem.discountRate) {
      discountAmount = lineTotal.times(this.lineItem.discountRate).div(100);
      this.lineItem.discount = discountAmount;
    } else if (this.lineItem.discount) {
      discountAmount = this.lineItem.discount;
    }
    
    // Calculate net amount (after discount, before tax)
    const netAmount = lineTotal.minus(discountAmount);
    
    // Calculate VAT
    const vatAmount = this.taxRate > 0 
      ? netAmount.times(this.taxRate).div(100)
      : new Decimal(0);
    
    // Set VAT tax
    const tax: Tax = {
        category: 'VAT',
        rate: this.taxRate,
        amount: vatAmount,
    };

    if (this.exemptionReason) {
        tax.exemptionReason = this.exemptionReason;
    }
    if (this.exemptionCode) {
        tax.exemptionCode = this.exemptionCode;
    }

    this.lineItem.taxes = [tax];
    
    // Add any custom taxes
    const totalTax = (this.lineItem.taxes || []).reduce(
      (sum, tax) => sum.plus(tax.amount),
      new Decimal(0)
    );
    
    // Set calculated values
    this.lineItem.lineTotal = lineTotal;
    this.lineItem.netAmount = netAmount;
    this.lineItem.totalTax = totalTax;
  }

  build(): LineItem {
    // Validate required fields
    if (!this.lineItem.description) {
      throw new Error('Description is required');
    }
    if (!this.lineItem.quantity) {
      throw new Error('Quantity is required');
    }
    if (!this.lineItem.unitPrice) {
      throw new Error('Unit price is required');
    }
    
    // Calculate totals
    this.calculateTotals();
    
    // Ensure all required fields are present
    const item: LineItem['item'] = {
      name: this.lineItem.description!,
      description: this.lineItem.description!,
    };
    if (this.lineItem.productCode) {
      item.sellers_item_identification = this.lineItem.productCode;
    }

    const price: LineItem['price'] = {
      price_amount: this.lineItem.unitPrice!.toNumber(),
    };
    if (this.lineItem.unitOfMeasure) {
      price.price_unit = this.lineItem.unitOfMeasure;
    }

    const lineItem: LineItem = {
      id: this.lineItem.id!,
      invoiced_quantity: this.lineItem.quantity!,
      item: item,
      price: price,
      taxes: this.lineItem.taxes!,
    };

    if (this.lineItem.lineTotal) {
      lineItem.line_extension_amount = this.lineItem.lineTotal.toNumber();
    }
    if (this.lineItem.hsnCode) {
      lineItem.hsn_code = this.lineItem.hsnCode;
    }
    if (this.lineItem.discountRate) {
      lineItem.discount_rate = this.lineItem.discountRate;
    }
    if (this.lineItem.discount) {
      lineItem.discount_amount = this.lineItem.discount.toNumber();
    }
    if (this.lineItem.notes) {
      lineItem.notes = this.lineItem.notes;
    }
    
    return lineItem;
  }

  static createSimple(
    description: string,
    quantity: number,
    unitPrice: number | string,
    taxRate?: number
  ): LineItem {
    return new LineItemBuilder()
      .setDescription(description)
      .setQuantity(quantity)
      .setUnitPrice(unitPrice)
      .setTaxRate(taxRate ?? DEFAULT_CONFIG.DEFAULT_TAX_RATE)
      .build();
  }

  static createWithDiscount(
    description: string,
    quantity: number,
    unitPrice: number | string,
    discountRate: number,
    taxRate?: number
  ): LineItem {
    return new LineItemBuilder()
      .setDescription(description)
      .setQuantity(quantity)
      .setUnitPrice(unitPrice)
      .setDiscountRate(discountRate)
      .setTaxRate(taxRate ?? DEFAULT_CONFIG.DEFAULT_TAX_RATE)
      .build();
  }

  static createTaxExempt(
    description: string,
    quantity: number,
    unitPrice: number | string,
    exemptionReason: string
  ): LineItem {
    return new LineItemBuilder()
      .setDescription(description)
      .setQuantity(quantity)
      .setUnitPrice(unitPrice)
      .setTaxExemption(exemptionReason)
      .build();
  }
}