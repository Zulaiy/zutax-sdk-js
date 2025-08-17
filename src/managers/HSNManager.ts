import { VAT_EXEMPTION_REASONS } from '../config/constants';

export interface HSNCode {
  code: string;
  description: string;
  category: string;
  taxRate: number;
  isExempt: boolean;
  exemptionReason?: string;
}

export class HSNManager {
  private static hsnDatabase: Map<string, HSNCode> = new Map();
  private static exemptCategories: Set<string> = new Set([
    'MEDICAL',
    'FOOD_BASIC',
    'INFANT',
    'EDUCATION',
    'AGRICULTURE'
  ]);

  static {
    // Initialize with common HSN codes
    this.initializeHSNCodes();
  }

  private static initializeHSNCodes(): void {
    // Medical supplies
    this.addHSNCode('3004', 'Medicaments', 'MEDICAL', 0, true, VAT_EXEMPTION_REASONS.MEDICAL);
    this.addHSNCode('3005', 'Wadding, gauze, bandages', 'MEDICAL', 0, true, VAT_EXEMPTION_REASONS.MEDICAL);
    this.addHSNCode('3006', 'Pharmaceutical preparations', 'MEDICAL', 0, true, VAT_EXEMPTION_REASONS.MEDICAL);
    
    // Basic food items
    this.addHSNCode('1001', 'Wheat and meslin', 'FOOD_BASIC', 0, true, VAT_EXEMPTION_REASONS.FOOD);
    this.addHSNCode('1006', 'Rice', 'FOOD_BASIC', 0, true, VAT_EXEMPTION_REASONS.FOOD);
    this.addHSNCode('0401', 'Milk and cream', 'FOOD_BASIC', 0, true, VAT_EXEMPTION_REASONS.FOOD);
    
    // Infant products
    this.addHSNCode('1901', 'Infant food preparations', 'INFANT', 0, true, VAT_EXEMPTION_REASONS.INFANT);
    this.addHSNCode('3401', 'Baby soap and cleansing preparations', 'INFANT', 0, true, VAT_EXEMPTION_REASONS.INFANT);
    
    // Educational materials
    this.addHSNCode('4901', 'Books, brochures, leaflets', 'EDUCATION', 0, true, VAT_EXEMPTION_REASONS.EDUCATION);
    this.addHSNCode('4902', 'Newspapers, journals', 'EDUCATION', 0, true, VAT_EXEMPTION_REASONS.EDUCATION);
    
    // Standard taxable items
    this.addHSNCode('8471', 'Computers and computer peripherals', 'ELECTRONICS', 7.5, false);
    this.addHSNCode('8517', 'Telephones and telecommunication equipment', 'ELECTRONICS', 7.5, false);
    this.addHSNCode('8703', 'Motor cars and vehicles', 'AUTOMOTIVE', 7.5, false);
    this.addHSNCode('9403', 'Furniture', 'FURNITURE', 7.5, false);
    this.addHSNCode('6109', 'T-shirts, singlets', 'TEXTILES', 7.5, false);
  }

  private static addHSNCode(
    code: string,
    description: string,
    category: string,
    taxRate: number,
    isExempt: boolean,
    exemptionReason?: string
  ): void {
    const hsnCode: HSNCode = {
      code,
      description,
      category,
      taxRate,
      isExempt,
    };

    if (exemptionReason) {
      hsnCode.exemptionReason = exemptionReason;
    }

    this.hsnDatabase.set(code, hsnCode);
  }

  static getHSNCode(code: string): HSNCode | null {
    // Try exact match first
    let hsn = this.hsnDatabase.get(code);
    
    // If not found, try with first 4 digits (chapter level)
    if (!hsn && code.length >= 4) {
      hsn = this.hsnDatabase.get(code.substring(0, 4));
    }
    
    return hsn || null;
  }

  static isExempt(hsnCode: string): boolean {
    const hsn = this.getHSNCode(hsnCode);
    return hsn?.isExempt || false;
  }

  static getTaxRate(hsnCode: string): number {
    const hsn = this.getHSNCode(hsnCode);
    return hsn?.taxRate ?? 7.5; // Default to standard VAT rate
  }

  static getExemptionReason(hsnCode: string): string | undefined {
    const hsn = this.getHSNCode(hsnCode);
    return hsn?.exemptionReason;
  }

  static validateHSNCode(code: string): boolean {
    // HSN codes should be 4-8 digits
    return /^\d{4,8}$/.test(code);
  }

  static getCategoryHSNCodes(category: string): HSNCode[] {
    const codes: HSNCode[] = [];
    this.hsnDatabase.forEach((hsn) => {
      if (hsn.category === category) {
        codes.push(hsn);
      }
    });
    return codes;
  }

  static getExemptHSNCodes(): HSNCode[] {
    const codes: HSNCode[] = [];
    this.hsnDatabase.forEach((hsn) => {
      if (hsn.isExempt) {
        codes.push(hsn);
      }
    });
    return codes;
  }

  static searchHSN(searchTerm: string): HSNCode[] {
    const results: HSNCode[] = [];
    const term = searchTerm.toLowerCase();
    
    this.hsnDatabase.forEach((hsn) => {
      if (
        hsn.code.includes(term) ||
        hsn.description.toLowerCase().includes(term) ||
        hsn.category.toLowerCase().includes(term)
      ) {
        results.push(hsn);
      }
    });
    
    return results;
  }

  static addCustomHSNCode(hsn: HSNCode): void {
    if (!this.validateHSNCode(hsn.code)) {
      throw new Error('Invalid HSN code format');
    }
    this.hsnDatabase.set(hsn.code, hsn);
  }

  static removeHSNCode(code: string): boolean {
    return this.hsnDatabase.delete(code);
  }

  static clearCustomHSNCodes(): void {
    this.hsnDatabase.clear();
    this.initializeHSNCodes();
  }

  static exportHSNCodes(): HSNCode[] {
    return Array.from(this.hsnDatabase.values());
  }

  static importHSNCodes(codes: HSNCode[]): void {
    codes.forEach((hsn) => {
      if (this.validateHSNCode(hsn.code)) {
        this.hsnDatabase.set(hsn.code, hsn);
      }
    });
  }

  static getStatistics(): {
    total: number;
    exempt: number;
    taxable: number;
    categories: Record<string, number>;
  } {
    let exempt = 0;
    let taxable = 0;
    const categories: Record<string, number> = {};
    
    this.hsnDatabase.forEach((hsn) => {
      if (hsn.isExempt) {
        exempt++;
      } else {
        taxable++;
      }
      
      categories[hsn.category] = (categories[hsn.category] || 0) + 1;
    });
    
    return {
      total: this.hsnDatabase.size,
      exempt,
      taxable,
      categories
    };
  }
}