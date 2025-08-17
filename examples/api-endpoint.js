/**
 * Example API endpoint showing how to use the FIRS invoice processor
 * with modern FIRS-compliant schema validation and QR code generation
 */

const express = require('express');
const { FIRSClient, InvoiceProcessor, validateInvoiceInput } = require('../dist');

const app = express();
app.use(express.json());

/**
 * POST /api/invoices/create
 * 
 * Creates and processes a FIRS-compliant invoice
 * 
 * Request Body: InvoiceInput (FIRS-compliant schema)
 */
app.post('/api/invoices/create', async (req, res) => {
  try {
    console.log('Processing invoice request...');
    
    // 1. Validate request structure using modern schema
    const validation = validateInvoiceInput(req.body);
    if (!validation.success) {
      return res.status(400).json({
        success: false,
        error: 'Invalid invoice format',
        details: validation.errors?.errors || []
      });
    }
    
    // 2. Process the invoice
    const result = await InvoiceProcessor.processInvoice(req.body);
    
    if (!result.success) {
      return res.status(400).json({
        success: false,
        error: 'Invoice processing failed',
        errors: result.errors,
        warnings: result.warnings
      });
    }
    
    // 3. Return success response
    res.json({
      success: true,
      data: {
        invoice: {
          businessId: result.invoice.business_id,
          invoiceNumber: result.invoice.invoiceNumber,
          invoiceType: result.invoice.invoiceType,
          currency: result.invoice.document_currency_code,
          totalAmount: result.invoice.legal_monetary_total?.payable_amount,
          lineItemCount: result.invoice.invoice_line?.length || 0,
          supplierName: result.invoice.accounting_supplier_party?.party_name,
          customerName: result.invoice.accounting_customer_party?.party_name
        },
        irn: result.irn,
        qrCode: result.qrCode, // FIRS-compliant Base64 encrypted data
        generatedAt: new Date().toISOString()
      },
      warnings: result.warnings
    });
    
  } catch (error) {
    console.error('Invoice processing error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error.message
    });
  }
});

/**
 * POST /api/invoices/validate
 * 
 * Validates invoice data without processing
 */
app.post('/api/invoices/validate', async (req, res) => {
  try {
    const validation = validateInvoiceInput(req.body);
    
    res.json({
      success: true,
      valid: validation.success,
      errors: validation.errors?.errors || [],
      data: validation.data || null
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Validation error',
      message: error.message
    });
  }
});

/**
 * Example request body for testing - FIRS-compliant format
 */
const exampleRequest = {
  business_id: "6dj03c76-1d83-4a39-a4de-51bd70547aef",
  invoiceNumber: "INV-2024-001",
  invoiceType: "381", // Commercial Invoice
  issueDate: "2024-06-15",
  dueDate: "2024-07-15",
  document_currency_code: "NGN",
  tax_currency_code: "NGN",
  
  // Required supplier party
  accounting_supplier_party: {
    party_name: "ABC Electronics Ltd",
    tin: "12345678901",
    email: "billing@abc.com",
    telephone: "+234 802 123 4567",
    business_description: "Electronics retail",
    postal_address: {
      street_name: "123 Marina Road",
      city_name: "Lagos",
      state: "Lagos",
      country: "NG"
    }
  },
  
  // Required customer party
  accounting_customer_party: {
    party_name: "XYZ Corporation",
    tin: "98765432109",
    email: "accounts@xyz.com",
    postal_address: {
      street_name: "456 Broad Street",
      city_name: "Lagos",
      country: "NG"
    }
  },
  
  // Required line items
  invoice_line: [
    {
      hsn_code: "8471",
      product_category: "GOODS",
      invoiced_quantity: 2,
      line_extension_amount: 900000,
      item: {
        name: "Laptop Computer",
        description: "Dell Inspiron 15 - 8GB RAM, 512GB SSD",
        sellers_item_identification: "DELL-INS-15-001"
      },
      price: {
        price_amount: 450000,
        base_quantity: 1,
        price_unit: "PIECE"
      }
    },
    {
      hsn_code: "8528",
      product_category: "GOODS",
      invoiced_quantity: 1,
      discount_rate: 10,
      discount_amount: 7500,
      line_extension_amount: 67500,
      item: {
        name: "Computer Monitor",
        description: "24-inch LED Monitor",
        sellers_item_identification: "MON-24-LED-001"
      },
      price: {
        price_amount: 75000,
        base_quantity: 1,
        price_unit: "PIECE"
      }
    }
  ],
  
  // Optional fields
  note: "Thank you for your business",
  payment_status: "PENDING",
  issue_time: "14:30:00",
  payment_terms_note: "Payment due within 30 days",
  buyer_reference: "PO-2024-001",
  
  // Payment means
  payment_means: [
    {
      payment_means_code: "10", // Bank transfer
      payment_due_date: "2024-07-15"
    }
  ],
  
  // Allowances/charges
  allowance_charge: [
    {
      charge_indicator: false, // discount
      amount: 5000
    }
  ],
  
  // Metadata
  metadata: {
    department: "IT",
    costCenter: "CC-100",
    orderReference: "ORD-2024-001"
  }
};

/**
 * Minimal example for basic invoice
 */
const minimalExample = {
  business_id: "6dj03c76-1d83-4a39-a4de-51bd70547aef",
  invoiceNumber: "INV-2024-002",
  invoiceType: "381",
  issueDate: "2024-06-15",
  
  accounting_supplier_party: {
    party_name: "Simple Business Ltd",
    tin: "12345678901",
    email: "info@simple.com",
    postal_address: {
      street_name: "123 Main Street",
      city_name: "Lagos",
      country: "NG"
    }
  },
  
  accounting_customer_party: {
    party_name: "Customer Corp",
    tin: "98765432109",
    email: "billing@customer.com",
    postal_address: {
      street_name: "456 Customer Ave",
      city_name: "Abuja",
      country: "NG"
    }
  },
  
  invoice_line: [
    {
      invoiced_quantity: 1,
      item: {
        name: "Service Fee",
        description: "Consulting service"
      },
      price: {
        price_amount: 100000,
        price_unit: "SERVICE"
      }
    }
  ]
};

// Add test endpoints
app.get('/api/invoices/example', (req, res) => {
  res.json({
    message: "Example request bodies for creating invoices",
    examples: {
      full: exampleRequest,
      minimal: minimalExample
    },
    endpoints: {
      create: "POST /api/invoices/create",
      validate: "POST /api/invoices/validate"
    },
    invoiceTypes: {
      "380": "Credit Note",
      "381": "Commercial Invoice", 
      "384": "Debit Note",
      "385": "Self Billed Invoice"
      // ... other types available
    }
  });
});

app.get('/api/invoices/schema', (req, res) => {
  res.json({
    message: "FIRS-compliant invoice schema",
    required_fields: [
      "business_id",
      "invoiceNumber", 
      "invoiceType",
      "issueDate",
      "accounting_supplier_party",
      "accounting_customer_party", 
      "invoice_line"
    ],
    party_schema: {
      party_name: "string (required)",
      tin: "string (8-14 digits, required)",
      email: "string (valid email, required)",
      telephone: "string (optional)",
      postal_address: {
        street_name: "string (required)",
        city_name: "string (required)",
        country: "string (2-letter code, default: NG)"
      }
    },
    line_item_schema: {
      invoiced_quantity: "number (positive, required)",
      item: {
        name: "string (required)",
        description: "string (required)"
      },
      price: {
        price_amount: "number (required)",
        price_unit: "string (default: PIECE)"
      }
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`FIRS Invoice API running on port ${PORT}`);
  console.log(`Test endpoint: http://localhost:${PORT}/api/invoices/example`);
  console.log(`Schema docs: http://localhost:${PORT}/api/invoices/schema`);
});