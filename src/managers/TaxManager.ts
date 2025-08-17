import Decimal from 'decimal.js';
import { Tax } from '../models/lineItem';
import { HSNManager } from './HSNManager';
import { DEFAULT_CONFIG, TAX_CATEGORIES } from '../config/constants';

export interface TaxCalculation {
  category: string;
  rate: number;
  baseAmount: Decimal;
  taxAmount: Decimal;
  exemptionReason?: string;
}

export interface TaxBreakdown {
  vat: Decimal;
  excise: Decimal;
  customs: Decimal;
  other: Decimal;
  total: Decimal;
  details: TaxCalculation[];
}

export class TaxManager {
  private static readonly VAT_RATE = DEFAULT_CONFIG.DEFAULT_TAX_RATE;
  private static readonly EXCISE_RATES: Map<string, number> = new Map([
    ['TOBACCO', 20],
    ['ALCOHOL', 15],
    ['LUXURY', 10]
  ]);

  /**
   * Calculates tax for a line item
   */
  static calculateLineTax(
    amount: Decimal | number | string,
    hsnCode?: string,
    customRate?: number
  ): TaxCalculation {
    const baseAmount = new Decimal(amount);
    
    // Check for HSN-based exemption
    if (hsnCode && HSNManager.isExempt(hsnCode)) {
      const calculation: TaxCalculation = {
        category: TAX_CATEGORIES.STANDARD_VAT,
        rate: 0,
        baseAmount,
        taxAmount: new Decimal(0),
      };
      const reason = HSNManager.getExemptionReason(hsnCode);
      if (reason) {
        calculation.exemptionReason = reason;
      }
      return calculation;
    }
    
    // Use custom rate or HSN rate or default rate
    const rate = customRate ?? (hsnCode ? HSNManager.getTaxRate(hsnCode) : this.VAT_RATE);
    const taxAmount = baseAmount.times(rate).div(100);
    
    return {
      category: TAX_CATEGORIES.STANDARD_VAT,
      rate,
      baseAmount,
      taxAmount
    };
  }

  /**
   * Calculates multiple taxes for an amount
   */
  static calculateMultipleTaxes(
    amount: Decimal | number | string,
    taxes: Array<{ category: string; rate: number }>
  ): TaxBreakdown {
    const baseAmount = new Decimal(amount);
    const breakdown: TaxBreakdown = {
      vat: new Decimal(0),
      excise: new Decimal(0),
      customs: new Decimal(0),
      other: new Decimal(0),
      total: new Decimal(0),
      details: []
    };
    
    taxes.forEach(tax => {
      const taxAmount = baseAmount.times(tax.rate).div(100);
      const calculation: TaxCalculation = {
        category: tax.category,
        rate: tax.rate,
        baseAmount,
        taxAmount
      };
      
      breakdown.details.push(calculation);
      
      switch (tax.category) {
        case TAX_CATEGORIES.STANDARD_VAT:
        case TAX_CATEGORIES.REDUCED_VAT:
        case TAX_CATEGORIES.ZERO_VAT:
          breakdown.vat = breakdown.vat.plus(taxAmount);
          break;
        case TAX_CATEGORIES.ALCOHOL_EXCISE_TAX:
        case TAX_CATEGORIES.TOBACCO_EXCISE_TAX:
        case TAX_CATEGORIES.FUEL_EXCISE_TAX:
          breakdown.excise = breakdown.excise.plus(taxAmount);
          break;
        case TAX_CATEGORIES.IMPORT_DUTY:
        case TAX_CATEGORIES.EXPORT_DUTY:
          breakdown.customs = breakdown.customs.plus(taxAmount);
          break;
        default:
          breakdown.other = breakdown.other.plus(taxAmount);
      }
      
      breakdown.total = breakdown.total.plus(taxAmount);
    });
    
    return breakdown;
  }

  /**
   * Calculates tax with cascading effect
   */
  static calculateCascadingTax(
    amount: Decimal | number | string,
    taxes: Array<{ category: string; rate: number }>
  ): TaxBreakdown {
    let currentAmount = new Decimal(amount);
    const breakdown: TaxBreakdown = {
      vat: new Decimal(0),
      excise: new Decimal(0),
      customs: new Decimal(0),
      other: new Decimal(0),
      total: new Decimal(0),
      details: []
    };
    
    taxes.forEach(tax => {
      const taxAmount = currentAmount.times(tax.rate).div(100);
      const calculation: TaxCalculation = {
        category: tax.category,
        rate: tax.rate,
        baseAmount: currentAmount,
        taxAmount
      };
      
      breakdown.details.push(calculation);
      currentAmount = currentAmount.plus(taxAmount); // Add tax to base for next calculation
      
      switch (tax.category) {
        case TAX_CATEGORIES.STANDARD_VAT:
        case TAX_CATEGORIES.REDUCED_VAT:
        case TAX_CATEGORIES.ZERO_VAT:
          breakdown.vat = breakdown.vat.plus(taxAmount);
          break;
        case TAX_CATEGORIES.ALCOHOL_EXCISE_TAX:
        case TAX_CATEGORIES.TOBACCO_EXCISE_TAX:
        case TAX_CATEGORIES.FUEL_EXCISE_TAX:
          breakdown.excise = breakdown.excise.plus(taxAmount);
          break;
        case TAX_CATEGORIES.IMPORT_DUTY:
        case TAX_CATEGORIES.EXPORT_DUTY:
          breakdown.customs = breakdown.customs.plus(taxAmount);
          break;
        default:
          breakdown.other = breakdown.other.plus(taxAmount);
      }
      
      breakdown.total = breakdown.total.plus(taxAmount);
    });
    
    return breakdown;
  }

  /**
   * Calculates reverse tax (tax inclusive price)
   */
  static calculateReverseTax(
    totalAmount: Decimal | number | string,
    taxRate: number
  ): { baseAmount: Decimal; taxAmount: Decimal } {
    const total = new Decimal(totalAmount);
    const divisor = new Decimal(100).plus(taxRate).div(100);
    const baseAmount = total.div(divisor);
    const taxAmount = total.minus(baseAmount);
    
    return { baseAmount, taxAmount };
  }

  /**
   * Validates tax calculations
   */
  static validateTaxCalculation(
    baseAmount: Decimal | number | string,
    taxAmount: Decimal | number | string,
    rate: number
  ): boolean {
    const base = new Decimal(baseAmount);
    const tax = new Decimal(taxAmount);
    const expectedTax = base.times(rate).div(100);
    
    // Allow for small rounding differences (0.01)
    const difference = tax.minus(expectedTax).abs();
    return difference.lessThanOrEqualTo(0.01);
  }

  /**
   * Converts Tax objects to TaxCalculation
   */
  static taxToCalculation(tax: Tax, baseAmount: Decimal): TaxCalculation {
    const calculation: TaxCalculation = {
      category: tax.category,
      rate: tax.rate,
      baseAmount,
      taxAmount: tax.amount,
    };

    if (tax.exemptionReason) {
      calculation.exemptionReason = tax.exemptionReason;
    }

    return calculation;
  }

  /**
   * Gets excise rate for a category
   */
  static getExciseRate(category: string): number {
    return this.EXCISE_RATES.get(category.toUpperCase()) || 0;
  }

  /**
   * Calculates withholding tax
   */
  static calculateWithholdingTax(
    amount: Decimal | number | string,
    rate: number = 10
  ): Decimal {
    const baseAmount = new Decimal(amount);
    return baseAmount.times(rate).div(100);
  }

  /**
   * Formats tax amount for display
   */
  static formatTaxAmount(amount: Decimal | number | string, currency: string = 'NGN'): string {
    const value = new Decimal(amount);
    return `${currency} ${value.toFixed(2)}`;
  }

  /**
   * Gets tax summary from multiple calculations
   */
  static getTaxSummary(calculations: TaxCalculation[]): {
    totalBase: Decimal;
    totalTax: Decimal;
    effectiveRate: number;
    categories: Record<string, Decimal>;
  } {
    const totalBase = calculations.reduce(
      (sum, calc) => sum.plus(calc.baseAmount),
      new Decimal(0)
    );
    
    const totalTax = calculations.reduce(
      (sum, calc) => sum.plus(calc.taxAmount),
      new Decimal(0)
    );
    
    const categories: Record<string, Decimal> = {};
    calculations.forEach(calc => {
      categories[calc.category] = (categories[calc.category] || new Decimal(0)).plus(calc.taxAmount);
    });
    
    const effectiveRate = totalBase.isZero() 
      ? 0 
      : totalTax.div(totalBase).times(100).toNumber();
    
    return {
      totalBase,
      totalTax,
      effectiveRate,
      categories
    };
  }

  /**
   * Applies tax holidays or special rates
   */
  static applyTaxHoliday(
    amount: Decimal | number | string,
    standardRate: number,
    holidayRate: number,
    isHolidayApplicable: boolean
  ): TaxCalculation {
    const baseAmount = new Decimal(amount);
    const rate = isHolidayApplicable ? holidayRate : standardRate;
    const taxAmount = baseAmount.times(rate).div(100);
    
    const calculation: TaxCalculation = {
      category: TAX_CATEGORIES.STANDARD_VAT,
      rate,
      baseAmount,
      taxAmount,
    };

    if (isHolidayApplicable) {
      calculation.exemptionReason = 'Tax holiday applied';
    }

    return calculation;
  }
}