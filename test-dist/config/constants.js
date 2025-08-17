"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VAT_EXEMPTION_REASONS = exports.FIRS_TAX_CATEGORIES_RESPONSE = exports.TAX_CATEGORIES = exports.FIRS_INVOICE_TYPES_RESPONSE = exports.INVOICE_TYPE_DESCRIPTIONS = exports.INVOICE_TYPES = exports.DEFAULT_CONFIG = exports.API_ENDPOINTS = void 0;
exports.getInvoiceTypeByCode = getInvoiceTypeByCode;
exports.getInvoiceCodeByValue = getInvoiceCodeByValue;
exports.isValidInvoiceTypeCode = isValidInvoiceTypeCode;
exports.getTaxCategoryByCode = getTaxCategoryByCode;
exports.getTaxCodeByValue = getTaxCodeByValue;
exports.isValidTaxCategoryCode = isValidTaxCategoryCode;
exports.API_ENDPOINTS = {
    VALIDATE_INVOICE: '/api/v1/invoice/validate',
    INVOICE_TYPES: '/api/v1/invoice/resources/invoice-types',
    TAX_CATEGORIES: '/api/v1/invoice/resources/tax-categories',
    VAT_EXEMPTIONS: '/api/v1/invoice/resources/vat-exemptions',
    PRODUCT_CODES: '/api/v1/invoice/resources/product-codes',
    SERVICE_CODES: '/api/v1/invoice/resources/service-codes',
    STATES: '/api/v1/invoice/resources/states',
    LGAS: '/api/v1/invoice/resources/lgas'
};
exports.DEFAULT_CONFIG = {
    API_TIMEOUT: 30000,
    MAX_RETRIES: 3,
    RETRY_DELAY: 1000,
    CACHE_TTL: 3600,
    QR_CODE_SIZE: 256,
    CURRENCY_CODE: 'NGN',
    COUNTRY_CODE: 'NG',
    DEFAULT_TAX_RATE: 7.5
};
exports.INVOICE_TYPES = {
    CREDIT_NOTE: '380',
    COMMERCIAL_INVOICE: '381',
    DEBIT_NOTE: '384',
    SELF_BILLED_INVOICE: '385',
    FACTORED_INVOICE: '386',
    STATEMENT_OF_ACCOUNT: '388',
    PURCHASE_ORDER: '389',
    PROFORMA_INVOICE: '390',
    CONSIGNMENT_INVOICE: '392',
    SELF_BILLED_CREDIT_NOTE: '393',
    SELF_BILLED_INVOICE_ALT: '394',
    CREDIT_NOTE_REQUEST: '395',
    INVOICE_REQUEST: '396',
    FINAL_SETTLEMENT: '397',
    BILL_OF_LADING: '399',
    WAYBILL: '400',
    SHIPPING_INSTRUCTIONS: '402',
    CERTIFICATE_OF_ORIGIN: '404',
    CUSTOMS_DECLARATION: '406',
    PACKING_LIST: '408'
};
exports.INVOICE_TYPE_DESCRIPTIONS = {
    [exports.INVOICE_TYPES.CREDIT_NOTE]: 'Credit Note',
    [exports.INVOICE_TYPES.COMMERCIAL_INVOICE]: 'Commercial Invoice',
    [exports.INVOICE_TYPES.DEBIT_NOTE]: 'Debit Note',
    [exports.INVOICE_TYPES.SELF_BILLED_INVOICE]: 'Self Billed Invoice',
    [exports.INVOICE_TYPES.FACTORED_INVOICE]: 'Factored Invoice',
    [exports.INVOICE_TYPES.STATEMENT_OF_ACCOUNT]: 'Statement of Account',
    [exports.INVOICE_TYPES.PURCHASE_ORDER]: 'Purchase Order',
    [exports.INVOICE_TYPES.PROFORMA_INVOICE]: 'Proforma Invoice',
    [exports.INVOICE_TYPES.CONSIGNMENT_INVOICE]: 'Consignment Invoice',
    [exports.INVOICE_TYPES.SELF_BILLED_CREDIT_NOTE]: 'Self-billed Credit Note',
    [exports.INVOICE_TYPES.SELF_BILLED_INVOICE_ALT]: 'Self-billed Invoice',
    [exports.INVOICE_TYPES.CREDIT_NOTE_REQUEST]: 'Credit Note Request',
    [exports.INVOICE_TYPES.INVOICE_REQUEST]: 'Invoice Request',
    [exports.INVOICE_TYPES.FINAL_SETTLEMENT]: 'Final Settlement',
    [exports.INVOICE_TYPES.BILL_OF_LADING]: 'Bill of Lading',
    [exports.INVOICE_TYPES.WAYBILL]: 'Waybill',
    [exports.INVOICE_TYPES.SHIPPING_INSTRUCTIONS]: 'Shipping Instructions',
    [exports.INVOICE_TYPES.CERTIFICATE_OF_ORIGIN]: 'Certificate of Origin',
    [exports.INVOICE_TYPES.CUSTOMS_DECLARATION]: 'Customs Declaration',
    [exports.INVOICE_TYPES.PACKING_LIST]: 'Packing List'
};
// FIRS API response format for invoice types
exports.FIRS_INVOICE_TYPES_RESPONSE = [
    { code: "380", value: "Credit Note" },
    { code: "381", value: "Commercial Invoice" },
    { code: "384", value: "Debit Note" },
    { code: "385", value: "Self Billed Invoice" },
    { code: "386", value: "Factored Invoice" },
    { code: "388", value: "Statement of Account" },
    { code: "389", value: "Purchase Order" },
    { code: "390", value: "Proforma Invoice" },
    { code: "392", value: "Consignment Invoice" },
    { code: "393", value: "Self-billed Credit Note" },
    { code: "394", value: "Self-billed Invoice" },
    { code: "395", value: "Credit Note Request" },
    { code: "396", value: "Invoice Request" },
    { code: "397", value: "Final Settlement" },
    { code: "399", value: "Bill of Lading" },
    { code: "400", value: "Waybill" },
    { code: "402", value: "Shipping Instructions" },
    { code: "404", value: "Certificate of Origin" },
    { code: "406", value: "Customs Declaration" },
    { code: "408", value: "Packing List" }
];
// Utility functions for working with FIRS invoice types
function getInvoiceTypeByCode(code) {
    const type = exports.FIRS_INVOICE_TYPES_RESPONSE.find(t => t.code === code);
    return type?.value;
}
function getInvoiceCodeByValue(value) {
    const type = exports.FIRS_INVOICE_TYPES_RESPONSE.find(t => t.value === value);
    return type?.code;
}
function isValidInvoiceTypeCode(code) {
    return exports.FIRS_INVOICE_TYPES_RESPONSE.some(t => t.code === code);
}
exports.TAX_CATEGORIES = {
    STANDARD_GST: 'STANDARD_GST',
    REDUCED_GST: 'REDUCED_GST',
    ZERO_GST: 'ZERO_GST',
    STANDARD_VAT: 'STANDARD_VAT',
    REDUCED_VAT: 'REDUCED_VAT',
    ZERO_VAT: 'ZERO_VAT',
    STATE_SALES_TAX: 'STATE_SALES_TAX',
    LOCAL_SALES_TAX: 'LOCAL_SALES_TAX',
    ALCOHOL_EXCISE_TAX: 'ALCOHOL_EXCISE_TAX',
    TOBACCO_EXCISE_TAX: 'TOBACCO_EXCISE_TAX',
    FUEL_EXCISE_TAX: 'FUEL_EXCISE_TAX',
    CORPORATE_INCOME_TAX: 'CORPORATE_INCOME_TAX',
    PERSONAL_INCOME_TAX: 'PERSONAL_INCOME_TAX',
    SOCIAL_SECURITY_TAX: 'SOCIAL_SECURITY_TAX',
    MEDICARE_TAX: 'MEDICARE_TAX',
    REAL_ESTATE_TAX: 'REAL_ESTATE_TAX',
    PERSONAL_PROPERTY_TAX: 'PERSONAL_PROPERTY_TAX',
    CARBON_TAX: 'CARBON_TAX',
    PLASTIC_TAX: 'PLASTIC_TAX',
    IMPORT_DUTY: 'IMPORT_DUTY',
    EXPORT_DUTY: 'EXPORT_DUTY',
    LUXURY_TAX: 'LUXURY_TAX',
    SERVICE_TAX: 'SERVICE_TAX',
    TOURISM_TAX: 'TOURISM_TAX'
};
// FIRS API response format for tax categories
exports.FIRS_TAX_CATEGORIES_RESPONSE = [
    { code: "STANDARD_GST", value: "Standard Goods and Services Tax" },
    { code: "REDUCED_GST", value: "Reduced Goods and Services Tax" },
    { code: "ZERO_GST", value: "Zero Goods and Services Tax" },
    { code: "STANDARD_VAT", value: "Standard Value-Added Tax" },
    { code: "REDUCED_VAT", value: "Reduced Value-Added Tax" },
    { code: "ZERO_VAT", value: "Zero Value-Added Tax" },
    { code: "STATE_SALES_TAX", value: "State Sales Tax" },
    { code: "LOCAL_SALES_TAX", value: "Local Sales Tax" },
    { code: "ALCOHOL_EXCISE_TAX", value: "Alcohol Excise Tax" },
    { code: "TOBACCO_EXCISE_TAX", value: "Tobacco Excise Tax" },
    { code: "FUEL_EXCISE_TAX", value: "Fuel Excise Tax" },
    { code: "CORPORATE_INCOME_TAX", value: "Corporate Income Tax" },
    { code: "PERSONAL_INCOME_TAX", value: "Personal Income Tax" },
    { code: "SOCIAL_SECURITY_TAX", value: "Social Security Tax" },
    { code: "MEDICARE_TAX", value: "Medicare Tax" },
    { code: "REAL_ESTATE_TAX", value: "Real Estate Tax" },
    { code: "PERSONAL_PROPERTY_TAX", value: "Personal Property Tax" },
    { code: "CARBON_TAX", value: "Carbon Tax" },
    { code: "PLASTIC_TAX", value: "Plastic Tax" },
    { code: "IMPORT_DUTY", value: "Import Duty" },
    { code: "EXPORT_DUTY", value: "Export Duty" },
    { code: "LUXURY_TAX", value: "Luxury Tax" },
    { code: "SERVICE_TAX", value: "Service Tax" },
    { code: "TOURISM_TAX", value: "Tourism Tax" }
];
// Utility functions for working with FIRS tax categories
function getTaxCategoryByCode(code) {
    const category = exports.FIRS_TAX_CATEGORIES_RESPONSE.find(t => t.code === code);
    return category?.value;
}
function getTaxCodeByValue(value) {
    const category = exports.FIRS_TAX_CATEGORIES_RESPONSE.find(t => t.value === value);
    return category?.code;
}
function isValidTaxCategoryCode(code) {
    return exports.FIRS_TAX_CATEGORIES_RESPONSE.some(t => t.code === code);
}
exports.VAT_EXEMPTION_REASONS = {
    MEDICAL: 'Medical supplies exemption',
    FOOD: 'Basic food items exemption',
    INFANT: 'Infant products exemption',
    EDUCATION: 'Educational materials exemption',
    EXPORT: 'Export goods exemption'
};
