import { apiClient } from './client';
import { resourceCache, ResourceCache } from '../cache/ResourceCache';
import { API_ENDPOINTS } from '../config/constants';

export interface VATExemption {
  code: string;
  description: string;
  category: string;
  validFrom?: string;
  validTo?: string;
}

export interface ProductCode {
  code: string;
  description: string;
  category: string;
  hsnCode?: string;
  taxRate?: number;
}

export interface ServiceCode {
  code: string;
  description: string;
  category: string;
  sacCode?: string;
  taxRate?: number;
}

export interface State {
  code: string;
  name: string;
  region?: string;
}

export interface LGA {
  code: string;
  name: string;
  stateCode: string;
  stateName?: string;
}

export interface InvoiceType {
  code: string;
  name: string;
  description?: string;
}

export interface TaxCategory {
  code: string;
  name: string;
  rate: number;
  description?: string;
}

// Default data for fallback when API is unavailable
const DEFAULT_DATA = {
  vatExemptions: [
    { code: 'MED01', description: 'Medical supplies', category: 'MEDICAL' },
    { code: 'FOOD01', description: 'Basic food items', category: 'FOOD' },
    { code: 'INF01', description: 'Infant products', category: 'INFANT' },
    { code: 'EDU01', description: 'Educational materials', category: 'EDUCATION' }
  ],
  states: [
    { code: 'LA', name: 'Lagos' },
    { code: 'AB', name: 'Abuja' },
    { code: 'KN', name: 'Kano' },
    { code: 'OG', name: 'Ogun' },
    { code: 'OY', name: 'Oyo' },
    { code: 'AN', name: 'Anambra' },
    { code: 'RV', name: 'Rivers' },
    { code: 'KD', name: 'Kaduna' }
  ],
  invoiceTypes: [
    { code: 'STD', name: 'Standard Invoice' },
    { code: 'CRN', name: 'Credit Note' },
    { code: 'DBN', name: 'Debit Note' },
    { code: 'PRF', name: 'Proforma Invoice' }
  ],
  taxCategories: [
    { code: 'VAT', name: 'Value Added Tax', rate: 7.5 },
    { code: 'EXC', name: 'Excise Duty', rate: 0 },
    { code: 'CUS', name: 'Customs Duty', rate: 0 },
    { code: 'WHT', name: 'Withholding Tax', rate: 10 }
  ]
};

export class ResourceAPI {
  /**
   * Fetches VAT exemptions
   */
  static async getVATExemptions(useCache: boolean = true): Promise<VATExemption[]> {
    const cacheKey = ResourceCache.KEY_PREFIXES.VAT_EXEMPTIONS;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const response = await apiClient.get<VATExemption[]>(API_ENDPOINTS.VAT_EXEMPTIONS);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch VAT exemptions, using defaults');
          return DEFAULT_DATA.vatExemptions;
        },
        3600 // 1 hour cache
      );
    }

    const response = await apiClient.get<VATExemption[]>(API_ENDPOINTS.VAT_EXEMPTIONS);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 3600);
      return response.data;
    }
    return DEFAULT_DATA.vatExemptions;
  }

  /**
   * Fetches product codes
   */
  static async getProductCodes(useCache: boolean = true): Promise<ProductCode[]> {
    const cacheKey = ResourceCache.KEY_PREFIXES.PRODUCT_CODES;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const response = await apiClient.get<ProductCode[]>(API_ENDPOINTS.PRODUCT_CODES);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch product codes, returning empty array');
          return [];
        },
        3600
      );
    }

    const response = await apiClient.get<ProductCode[]>(API_ENDPOINTS.PRODUCT_CODES);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 3600);
      return response.data;
    }
    return [];
  }

  /**
   * Fetches service codes
   */
  static async getServiceCodes(useCache: boolean = true): Promise<ServiceCode[]> {
    const cacheKey = ResourceCache.KEY_PREFIXES.SERVICE_CODES;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const response = await apiClient.get<ServiceCode[]>(API_ENDPOINTS.SERVICE_CODES);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch service codes, returning empty array');
          return [];
        },
        3600
      );
    }

    const response = await apiClient.get<ServiceCode[]>(API_ENDPOINTS.SERVICE_CODES);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 3600);
      return response.data;
    }
    return [];
  }

  /**
   * Fetches states
   */
  static async getStates(useCache: boolean = true): Promise<State[]> {
    const cacheKey = ResourceCache.KEY_PREFIXES.STATES;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const response = await apiClient.get<State[]>(API_ENDPOINTS.STATES);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch states, using defaults');
          return DEFAULT_DATA.states;
        },
        7200 // 2 hours cache
      );
    }

    const response = await apiClient.get<State[]>(API_ENDPOINTS.STATES);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 7200);
      return response.data;
    }
    return DEFAULT_DATA.states;
  }

  /**
   * Fetches LGAs (Local Government Areas)
   */
  static async getLGAs(stateCode?: string, useCache: boolean = true): Promise<LGA[]> {
    const cacheKey = stateCode 
      ? ResourceCache.createKey(ResourceCache.KEY_PREFIXES.LGAS, stateCode)
      : ResourceCache.KEY_PREFIXES.LGAS;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const endpoint = stateCode 
            ? `${API_ENDPOINTS.LGAS}?state=${stateCode}`
            : API_ENDPOINTS.LGAS;
          
          const response = await apiClient.get<LGA[]>(endpoint);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch LGAs, returning empty array');
          return [];
        },
        7200
      );
    }

    const endpoint = stateCode 
      ? `${API_ENDPOINTS.LGAS}?state=${stateCode}`
      : API_ENDPOINTS.LGAS;
    
    const response = await apiClient.get<LGA[]>(endpoint);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 7200);
      return response.data;
    }
    return [];
  }

  /**
   * Fetches invoice types
   */
  static async getInvoiceTypes(useCache: boolean = true): Promise<InvoiceType[]> {
    const cacheKey = ResourceCache.KEY_PREFIXES.INVOICE_TYPES;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const response = await apiClient.get<InvoiceType[]>(API_ENDPOINTS.INVOICE_TYPES);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch invoice types, using defaults');
          return DEFAULT_DATA.invoiceTypes;
        },
        7200
      );
    }

    const response = await apiClient.get<InvoiceType[]>(API_ENDPOINTS.INVOICE_TYPES);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 7200);
      return response.data;
    }
    return DEFAULT_DATA.invoiceTypes;
  }

  /**
   * Fetches tax categories
   */
  static async getTaxCategories(useCache: boolean = true): Promise<TaxCategory[]> {
    const cacheKey = ResourceCache.KEY_PREFIXES.TAX_CATEGORIES;

    if (useCache) {
      return await resourceCache.getOrSet(
        cacheKey,
        async () => {
          const response = await apiClient.get<TaxCategory[]>(API_ENDPOINTS.TAX_CATEGORIES);
          if (response.success && response.data) {
            return response.data;
          }
          console.warn('Failed to fetch tax categories, using defaults');
          return DEFAULT_DATA.taxCategories;
        },
        7200
      );
    }

    const response = await apiClient.get<TaxCategory[]>(API_ENDPOINTS.TAX_CATEGORIES);
    if (response.success && response.data) {
      resourceCache.set(cacheKey, response.data, 7200);
      return response.data;
    }
    return DEFAULT_DATA.taxCategories;
  }

  /**
   * Refreshes all cached resources
   */
  static async refreshAllResources(): Promise<void> {
    console.log('Refreshing all resources...');
    
    // Clear all resource caches
    Object.values(ResourceCache.KEY_PREFIXES).forEach(prefix => {
      resourceCache.delete(prefix);
    });

    // Fetch all resources in parallel
    await Promise.all([
      this.getVATExemptions(false),
      this.getProductCodes(false),
      this.getServiceCodes(false),
      this.getStates(false),
      this.getLGAs(undefined, false),
      this.getInvoiceTypes(false),
      this.getTaxCategories(false)
    ]);

    console.log('All resources refreshed');
  }

  /**
   * Preloads essential resources
   */
  static async preloadResources(): Promise<void> {
    console.log('Preloading essential resources...');
    
    await Promise.all([
      this.getVATExemptions(),
      this.getStates(),
      this.getInvoiceTypes(),
      this.getTaxCategories()
    ]);

    console.log('Essential resources preloaded');
  }

  /**
   * Gets resource by code
   */
  static async getStateByCode(code: string): Promise<State | null> {
    const states = await this.getStates();
    return states.find(s => s.code === code) || null;
  }

  static async getLGAByCode(code: string, stateCode?: string): Promise<LGA | null> {
    const lgas = await this.getLGAs(stateCode);
    return lgas.find(l => l.code === code) || null;
  }

  static async getVATExemptionByCode(code: string): Promise<VATExemption | null> {
    const exemptions = await this.getVATExemptions();
    return exemptions.find(e => e.code === code) || null;
  }
}