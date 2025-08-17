# FIRS E-Invoice JavaScript/TypeScript SDK

A comprehensive JavaScript/TypeScript SDK for integrating with the Nigerian Federal Inland Revenue Service (FIRS) E-Invoicing system. This SDK provides complete functionality for invoice generation, validation, IRN generation, QR code creation, digital signing, and API integration.

## Features

- 📄 **Invoice Management**: Create and validate invoices with builder pattern
- 🔐 **Digital Signing**: PKI-based digital signature generation and verification
- 📊 **QR Code Generation**: Generate QR codes for invoice verification
- 🆔 **IRN Generation**: Unique Invoice Reference Number generation
- 💰 **Tax Calculation**: Automatic VAT calculation with exemption support
- 🏷️ **HSN Code Management**: Product classification and tax rate determination
- 🔄 **API Integration**: Complete FIRS API client with retry logic
- 💾 **Resource Caching**: Intelligent caching for API resources
- ✅ **Validation**: Multi-stage invoice validation (local + API)
- 📦 **TypeScript Support**: Full TypeScript definitions included

## Installation

```bash
npm install firs-einvoice-js

# or using yarn
yarn add firs-einvoice-js
```

## Quick Start

### 1. Set Up Environment Variables

Create a `.env` file in your project root:

```env
FIRS_API_KEY=your_api_key_here
FIRS_API_SECRET=your_api_secret_here
FIRS_BASE_URL=https://api-sandbox.firs.gov.ng
FIRS_ENVIRONMENT=sandbox
FIRS_BUSINESS_ID=your_business_uuid_here
FIRS_SERVICE_ID=your_service_id_here
CACHE_TTL=3600
OUTPUT_DIR=./output
```

### 2. Initialize the Client

```javascript
const { FIRSClient } = require('firs-einvoice-js');

// Initialize with environment variables (default)
const client = new FIRSClient({
  apiKey: process.env.FIRS_API_KEY,
  apiSecret: process.env.FIRS_API_SECRET,
  environment: 'sandbox'
});

// OR: Initialize with runtime business context for multi-tenant apps
const client = new FIRSClient({
  apiKey: process.env.FIRS_API_KEY,
  apiSecret: process.env.FIRS_API_SECRET,
  environment: 'sandbox'
});

// Set business context at runtime (for multi-tenant scenarios)
client.setBusinessContext({
  businessId: 'tenant-specific-business-id',
  serviceId: 'tenant-specific-service-id',
  businessName: 'Tenant Business Name',
  defaultSupplier: supplierObject,
  paymentBaseUrl: 'https://payment.example.com',
  customFields: {
    department: 'Sales',
    region: 'West Africa'
  }
});
```

### 3. Create an Invoice

```javascript
// Create supplier
const supplier = {
  id: 'SUP-001',
  businessId: 'BUS-001',
  name: 'ABC Electronics Ltd',
  taxId: 'TIN123456789',
  email: 'billing@abcelectronics.ng',
  phone: '+234 802 123 4567',
  address: {
    streetAddress: '123 Marina Road',
    city: 'Lagos',
    stateCode: 'LA',
    countryCode: 'NG'
  }
};

// Create customer
const customer = {
  id: 'CUS-001',
  name: 'XYZ Corporation',
  customerType: 'BUSINESS',
  taxId: 'TIN987654321',
  email: 'accounts@xyzcorp.ng',
  phone: '+234 803 456 7890',
  address: {
    streetAddress: '456 Broad Street',
    city: 'Lagos',
    stateCode: 'LA',
    countryCode: 'NG'
  }
};

// Build invoice with FIRS-compliant fields
const invoice = client.createInvoiceBuilder()
  .setBusinessId('6dj03c76-1d83-4a39-a4de-51bd70547aef') // FIRS business UUID
  .setInvoiceNumber('INV-2024-001')
  .setInvoiceType('381') // Commercial Invoice (381), Credit Note (380), etc.
  .setDocumentCurrencyCode('NGN')
  .setTaxCurrencyCode('NGN')
  .setAccountingSupplierParty(supplier) // FIRS field name
  .setAccountingCustomerParty(customer) // FIRS field name
  .addSimpleLineItem('Laptop Computer', 2, 450000, 7.5)
  .addSimpleLineItem('Office Chair', 5, 25000, 7.5)
  .setPaymentTermsNote('Payment due within 30 days')
  .setNote('Thank you for your business')
  .setBuyerReference('PO-2024-789')
  .setOrderReference('ORD-2024-456')
  .setActualDeliveryDate('2024-06-15')
  .addPaymentMeans({
    payment_means_code: '10', // Bank transfer
    payment_due_date: '2024-07-15'
  })
  .setLegalMonetaryTotal({
    line_extension_amount: 1025000,
    tax_exclusive_amount: 1025000,
    tax_inclusive_amount: 1101875,
    payable_amount: 1101875
  })
  .build();
```

### 4. Generate IRN and QR Code

```javascript
// Generate IRN
const irn = client.generateIRN(invoice);
console.log('IRN:', irn);

// Generate QR code
const qrCode = await client.generateQRCode(invoice);
console.log('QR Code generated');

// Save QR code to file
const qrPath = await client.generateQRCodeToFile(invoice);
console.log('QR code saved to:', qrPath);
```

### 5. Submit Invoice to FIRS

```javascript
// Submit invoice
const result = await client.submitInvoice(invoice);

if (result.success) {
  console.log('Invoice submitted successfully');
  console.log('IRN:', result.irn);
  console.log('QR Code:', result.qrCode);
} else {
  console.log('Submission failed:', result.validationResult.errors);
}
```

## Advanced Usage

### Runtime Configuration (Multi-Tenant Support)

For applications serving multiple businesses/tenants:

```javascript
// Create a client instance per request/tenant
function createTenantClient(tenantConfig) {
  const client = new FIRSClient({
    apiKey: process.env.FIRS_API_KEY,
    apiSecret: process.env.FIRS_API_SECRET
  });
  
  // Inject tenant-specific configuration
  client.setBusinessContext({
    businessId: tenantConfig.firsBusinessId,
    serviceId: tenantConfig.firsServiceId,
    businessName: tenantConfig.name,
    defaultSupplier: {
      id: tenantConfig.id,
      businessId: tenantConfig.firsBusinessId,
      name: tenantConfig.name,
      taxId: tenantConfig.tin,
      email: tenantConfig.email,
      phone: tenantConfig.phone,
      address: tenantConfig.address
    }
  });
  
  // Customize QR codes per tenant
  client.setQRCustomization({
    template: 'payment', // minimal, detailed, payment, verification
    includePaymentUrl: true,
    customContent: {
      brandName: tenantConfig.brandName,
      supportEmail: tenantConfig.supportEmail
    }
  });
  
  return client;
}

// Usage in request handler
app.post('/api/invoice', async (req, res) => {
  const tenant = await getTenantFromRequest(req);
  const client = createTenantClient(tenant);
  
  const invoice = client.createInvoiceBuilder()
    .setSupplierFromContext() // Uses tenant's default supplier
    .addMetadataFromContext() // Adds tenant's custom fields
    // ... rest of invoice
    .build();
  
  const result = await client.submitInvoice(invoice);
  res.json(result);
});
```

### Complete FIRS Schema Fields

The SDK now supports all FIRS invoice schema fields:

```javascript
const invoice = client.createInvoiceBuilder()
  // Mandatory fields
  .setBusinessId('uuid')
  .setIRN('INV001-94ND90NR-20240611')
  .setIssueDate('2024-05-14')
  .setInvoiceType('381')
  .setDocumentCurrencyCode('NGN')
  .setTaxCurrencyCode('NGN')
  
  // Optional date/time fields
  .setDueDate('2024-06-14')
  .setIssueTime('17:59:04')
  .setTaxPointDate('2024-05-14')
  .setActualDeliveryDate('2024-05-14')
  
  // Status and notes
  .setPaymentStatus('PENDING')
  .setNote('Invoice note')
  .setPaymentTermsNote('Payment terms')
  
  // References
  .setAccountingCost('2000')
  .setBuyerReference('BUYER-REF')
  .setOrderReference('ORDER-REF')
  
  // Document references
  .addBillingReference({
    irn: 'PREV-INV-001',
    issue_date: '2024-04-14'
  })
  .setDispatchDocumentReference({
    irn: 'DISPATCH-001',
    issue_date: '2024-05-10'
  })
  .setReceiptDocumentReference({
    irn: 'RECEIPT-001',
    issue_date: '2024-05-12'
  })
  
  // Delivery period
  .setInvoiceDeliveryPeriod({
    start_date: '2024-05-01',
    end_date: '2024-05-31'
  })
  
  // Parties
  .setAccountingSupplierParty(supplier)
  .setAccountingCustomerParty(customer)
  .setPayeeParty(payeeParty)
  .setBillParty(billingParty)
  .setShipParty(shippingParty)
  .setTaxRepresentativeParty(taxAgent)
  
  // Payment means
  .addPaymentMeans({
    payment_means_code: '10',
    payment_due_date: '2024-06-14'
  })
  
  // Allowances and charges
  .addAllowanceCharge({
    charge_indicator: true, // true for charge, false for discount
    amount: 500
  })
  
  // Tax totals
  .addTaxTotal({
    tax_amount: 76.88,
    tax_subtotal: [{
      taxable_amount: 1025,
      tax_amount: 76.88,
      tax_category: {
        id: 'STANDARD_VAT',
        percent: 7.5
      }
    }]
  })
  
  // Legal monetary total
  .setLegalMonetaryTotal({
    line_extension_amount: 1025,
    tax_exclusive_amount: 1025,
    tax_inclusive_amount: 1101.88,
    payable_amount: 1101.88
  })
  
  .build();
```

## Advanced Usage

### Line Item Builder

Create complex line items with discounts and tax exemptions:

```javascript
const { LineItemBuilder } = require('firs-einvoice-js');

// Standard line item
const standardItem = LineItemBuilder.createSimple(
  'Product Name',
  10,      // quantity
  5000,    // unit price
  7.5      // tax rate
);

// Line item with discount
const discountItem = LineItemBuilder.createWithDiscount(
  'Product Name',
  10,      // quantity
  5000,    // unit price
  10,      // discount rate (%)
  7.5      // tax rate
);

// Tax-exempt line item
const exemptItem = LineItemBuilder.createTaxExempt(
  'Medical Supplies',
  20,      // quantity
  3000,    // unit price
  'Medical supplies exemption'
);

// Custom line item with HSN code
const customItem = new LineItemBuilder()
  .setDescription('Computer Monitor')
  .setHSNCode('8471')
  .setQuantity(3)
  .setUnitPrice(75000)
  .setDiscountRate(5)
  .setTaxRate(7.5)
  .setNotes('4K Display')
  .build();
```

### HSN Code Management

```javascript
const { HSNManager } = require('firs-einvoice-js');

// Look up HSN code
const hsnInfo = HSNManager.getHSNCode('3004'); // Medical supplies
console.log('HSN Info:', hsnInfo);

// Check if product is tax-exempt
const isExempt = HSNManager.isExempt('3004');
console.log('Is Exempt:', isExempt);

// Get tax rate for HSN code
const taxRate = HSNManager.getTaxRate('8471'); // Electronics
console.log('Tax Rate:', taxRate);

// Search HSN codes
const results = HSNManager.searchHSN('computer');
console.log('Search Results:', results);
```

### Tax Calculations

```javascript
const { TaxManager } = require('firs-einvoice-js');

// Calculate simple tax
const tax = TaxManager.calculateLineTax(100000, '8471');
console.log('Tax Amount:', tax.taxAmount.toString());

// Calculate multiple taxes
const multipleTaxes = TaxManager.calculateMultipleTaxes(100000, [
  { category: 'VAT', rate: 7.5 },
  { category: 'EXCISE', rate: 5 }
]);
console.log('Total Tax:', multipleTaxes.total.toString());

// Calculate reverse tax (from total amount)
const reverse = TaxManager.calculateReverseTax(107500, 7.5);
console.log('Base Amount:', reverse.baseAmount.toString());
console.log('Tax Amount:', reverse.taxAmount.toString());
```

### Digital Signing

```javascript
const { DigitalSigner } = require('firs-einvoice-js');

// Create signer instance
const signer = new DigitalSigner();

// Sign IRN
const signResult = signer.signIRN(irn);
console.log('Signature:', signResult.signature);

// Verify signature
const verifyResult = signer.verifyIRN(
  irn,
  signResult.signature,
  signResult.timestamp
);
console.log('Valid:', verifyResult.valid);

// Generate test key pair
const keyPair = await DigitalSigner.generateKeyPair(2048);
console.log('Keys generated');
```

### Resource Fetching

```javascript
// Fetch VAT exemptions
const exemptions = await client.getVATExemptions();
console.log('VAT Exemptions:', exemptions);

// Fetch states
const states = await client.getStates();
console.log('States:', states);

// Fetch LGAs for a state
const lgas = await client.getLGAs('LA'); // Lagos
console.log('LGAs:', lgas);

// Preload all resources
await client.preloadResources();
console.log('Resources preloaded');

// Refresh cached resources
await client.refreshResources();
console.log('Resources refreshed');
```

### Caching

```javascript
const { resourceCache } = require('firs-einvoice-js');

// Set cache value
resourceCache.set('my_key', { data: 'value' }, 3600);

// Get cache value
const cached = resourceCache.get('my_key');

// Check cache statistics
const stats = resourceCache.getStats();
console.log('Cache Stats:', stats);

// Clear cache
resourceCache.clear();
```

### Batch Operations

```javascript
// Create multiple invoices
const invoices = [invoice1, invoice2, invoice3];

// Batch validate
const results = await client.batchValidateInvoices(invoices);
results.forEach((result, index) => {
  console.log(`Invoice ${index + 1}:`, result.success);
});
```

## API Reference

### FIRSClient

Main client class for interacting with FIRS E-Invoice system.

#### Methods

- `createInvoiceBuilder()`: Create new invoice builder
- `createLineItemBuilder()`: Create new line item builder
- `validateInvoice(invoice)`: Validate invoice locally
- `submitInvoice(invoice)`: Submit invoice to FIRS
- `generateIRN(invoice)`: Generate IRN for invoice
- `generateQRCode(invoice)`: Generate QR code
- `generateQRCodeToFile(invoice, path?)`: Save QR code to file
- `signInvoice(invoice)`: Digitally sign invoice
- `verifyInvoiceSignature(invoice)`: Verify invoice signature
- `getVATExemptions()`: Fetch VAT exemptions
- `getProductCodes()`: Fetch product codes
- `getServiceCodes()`: Fetch service codes
- `getStates()`: Fetch Nigerian states
- `getLGAs(stateCode?)`: Fetch Local Government Areas
- `getInvoiceStatus(irn)`: Get invoice status by IRN
- `cancelInvoice(irn, reason)`: Cancel an invoice
- `saveInvoiceToFile(invoice, path?)`: Save invoice to JSON file

### InvoiceBuilder

Builder class for creating invoices.

#### Methods

- `setInvoiceNumber(number)`: Set invoice number
- `setInvoiceType(type)`: Set invoice type (STANDARD, CREDIT_NOTE, etc.)
- `setSupplier(supplier)`: Set supplier information
- `setCustomer(customer)`: Set customer information
- `addLineItem(item)`: Add line item
- `addSimpleLineItem(description, quantity, price, taxRate?)`: Add simple line item
- `setPaymentTerms(terms)`: Set payment terms
- `setPaymentMethod(method)`: Set payment method
- `build()`: Build and return invoice

### LineItemBuilder

Builder class for creating line items.

#### Methods

- `setDescription(description)`: Set item description
- `setHSNCode(code)`: Set HSN code
- `setQuantity(quantity)`: Set quantity
- `setUnitPrice(price)`: Set unit price
- `setDiscountRate(rate)`: Set discount percentage
- `setTaxRate(rate)`: Set tax rate
- `setTaxExemption(reason, code?)`: Set tax exemption
- `build()`: Build and return line item

## Testing

Run the comprehensive test suite:

```bash
# Install dependencies
npm install

# Build the TypeScript code
npm run build

# Run tests
npm test
```

The test suite covers:
- Line item creation
- Invoice building
- HSN code management
- Tax calculations
- IRN generation
- Digital signing
- QR code generation
- Invoice validation
- Resource fetching
- Cache operations
- API submission

Test outputs are saved to the `test-output` directory.

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `FIRS_API_KEY` | FIRS API key | Required |
| `FIRS_API_SECRET` | FIRS API secret | Required |
| `FIRS_BASE_URL` | FIRS API base URL | https://api-sandbox.firs.gov.ng |
| `FIRS_ENVIRONMENT` | Environment (sandbox/production) | sandbox |
| `FIRS_BUSINESS_ID` | Default business UUID from FIRS | Optional |
| `FIRS_SERVICE_ID` | Service ID for IRN generation | Auto-generated |
| `CACHE_TTL` | Cache time-to-live in seconds | 3600 |
| `CERT_PATH` | Path to certificate file | Optional |
| `PRIVATE_KEY_PATH` | Path to private key file | Optional |
| `OUTPUT_DIR` | Output directory for files | ./test-output |

### Programmatic Configuration

```javascript
const client = new FIRSClient({
  apiKey: 'your_api_key',
  apiSecret: 'your_api_secret',
  baseUrl: 'https://api-sandbox.firs.gov.ng',
  environment: 'sandbox',
  cacheTTL: 3600,
  outputDir: './output',
  timeout: 30000,
  maxRetries: 3,
  retryDelay: 1000
});
```

## Error Handling

```javascript
try {
  const result = await client.submitInvoice(invoice);
  if (result.success) {
    console.log('Success:', result.irn);
  } else {
    console.error('Validation errors:', result.validationResult.errors);
  }
} catch (error) {
  console.error('API error:', error.message);
}
```

## TypeScript Support

Full TypeScript support with type definitions:

```typescript
import { 
  FIRSClient, 
  Invoice, 
  InvoiceBuilder,
  LineItem,
  Supplier,
  Customer 
} from 'firs-einvoice-js';

const client: FIRSClient = new FIRSClient();

const invoice: Invoice = client.createInvoiceBuilder()
  .setInvoiceNumber('INV-001')
  // ... builder methods
  .build();
```

## Standards Compliance

This SDK implements the following standards:
- **UBL (Universal Business Language)**: Invoice structure
- **ISO 27001**: Information security
- **ISO 20022**: Financial messaging
- **PEPPOL**: Procurement standards
- **HSN Codes**: Product classification

## Support

For issues, questions, or contributions:
- GitHub Issues: [Report bugs or request features]
- Documentation: [Full API documentation]
- FIRS Support: Contact FIRS technical support

## License

MIT License - See LICENSE file for details

## Disclaimer

This SDK is provided as-is for integration with the FIRS E-Invoicing system. Ensure compliance with all Nigerian tax regulations and FIRS requirements when using this SDK in production.