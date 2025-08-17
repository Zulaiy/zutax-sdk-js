export interface Address {
  streetAddress: string;
  additionalStreetAddress?: string;
  city: string;
  postalCode?: string;
  stateCode: string;
  countryCode: string;
  lgaCode?: string;
}

export interface Party {
  id: string;
  name: string;
  taxId?: string;
  registrationNumber?: string;
  email?: string;
  phone?: string;
  address: Address;
  contactPerson?: string;
  businessType?: 'B2B' | 'B2C' | 'B2G';
}

export interface Supplier extends Party {
  businessId: string;
  tradeName?: string;
  industryClassification?: string;
}

export interface Customer extends Party {
  customerType: 'INDIVIDUAL' | 'BUSINESS' | 'GOVERNMENT';
  loyaltyNumber?: string;
}