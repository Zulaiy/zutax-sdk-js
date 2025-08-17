#!/usr/bin/env node

/**
 * QR Code Generation Demo
 * Demonstrates how to generate FIRS-compliant QR codes for invoices
 */

import { FIRSClient } from '../dist/index.js';
import { InvoiceBuilder } from '../dist/builders/InvoiceBuilder.js';
import { LineItemBuilder } from '../dist/builders/LineItemBuilder.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('==========================================');
console.log('FIRS QR Code Generation Demo');
console.log('==========================================');

async function demonstrateQRCodeGeneration() {
  try {
    // 1. Create a FIRS client
    const client = new FIRSClient({
      apiKey: 'demo_key',
      apiSecret: 'demo_secret',
      environment: 'sandbox',
      outputDir: './demo-output'
    });

    // 2. Build an invoice using the builder pattern
    console.log('\n📋 Building sample invoice...');
    
    const supplier = {
      party_name: "Demo Supplier Ltd",
      tin: "12345678901",
      email: "supplier@demo.com",
      telephone: "+234-801-234-5678",
      business_description: "Professional software and technology services",
      postal_address: {
        street_name: "123 Business District",
        city_name: "Lagos",
        state: "Lagos",
        country: "NG",
        postal_zone: "100001"
      }
    };

    const customer = {
      party_name: "Demo Customer Corp",
      tin: "98765432109",
      email: "customer@demo.com",
      telephone: "+234-802-987-6543",
      business_description: "Corporate client services",
      postal_address: {
        street_name: "456 Commercial Avenue",
        city_name: "Abuja",
        state: "FCT",
        country: "NG",
        postal_zone: "900001"
      }
    };

    const lineItem1 = {
      hsn_code: "8523",
      product_category: "SERVICES",
      invoiced_quantity: 1,
      line_extension_amount: 150000,
      item: {
        name: "Professional Software License",
        description: "Annual software license for business operations",
        sellers_item_identification: "LICENSE-PROF-2024"
      },
      price: {
        price_amount: 150000,
        base_quantity: 1,
        price_unit: "YEAR"
      }
    };

    const lineItem2 = {
      hsn_code: "9983",
      product_category: "SERVICES",
      invoiced_quantity: 12,
      line_extension_amount: 300000,
      item: {
        name: "Technical Support",
        description: "12 months technical support service",
        sellers_item_identification: "SUPPORT-TECH-2024"
      },
      price: {
        price_amount: 25000,
        base_quantity: 1,
        price_unit: "MONTH"
      }
    };

    const invoice = new InvoiceBuilder()
      .setBusinessId("6d003c76-1d83-4a39-a4de-51bd70547aef")
      .setInvoiceNumber("INV-2024-001")
      .setInvoiceType("381") // Commercial Invoice
      .setIssueDate(new Date())
      .setDueDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)) // 30 days from now
      .setAccountingSupplierParty(supplier)
      .setAccountingCustomerParty(customer)
      .addLineItem(lineItem1)
      .addLineItem(lineItem2)
      .setCurrency("NGN")
      .setNote("Demo invoice for QR code generation testing")
      .build();

    console.log(`✅ Invoice created: ${invoice.invoiceNumber}`);
    console.log(`   Supplier: ${supplier.party_name}`);
    console.log(`   Customer: ${customer.party_name}`);
    console.log(`   Line Items: ${invoice.invoice_line.length}`);
    console.log(`   Total Amount: ₦${invoice.legal_monetary_total.payable_amount.toLocaleString()}`);

    // 3. Generate QR Code using different methods
    console.log('\n🔲 Generating QR codes...');

    // Method 1: Using FIRSClient (recommended)
    const qrCodeDataUrl = await client.generateQRCode(invoice, {
      businessInfo: {
        name: "Demo Company",
        paymentUrl: "https://pay.demo.com",
        contactInfo: "support@demo.com"
      }
    });

    console.log('✅ QR Code generated as Data URL (FIRS-compliant encrypted data)');
    console.log(`   Length: ${qrCodeDataUrl.length} characters`);
    console.log('   Contains: Base64 encrypted IRN data as per FIRS specification');

    // Method 2: Generate and save to file
    const outputDir = path.join(__dirname, '../demo-output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const qrFilePath = await client.generateQRCodeToFile(invoice, 
      path.join(outputDir, 'demo-invoice-qr.png')
    );

    console.log(`✅ QR Code saved to file: ${qrFilePath}`);

    // 4. Generate QR codes with different options
    console.log('\n🎨 Generating QR codes with custom options...');

    // High resolution QR code
    const highResQR = await client.generateQRCode(invoice, {
      qrOptions: {
        size: 512,
        margin: 4,
        errorCorrectionLevel: 'H'
      }
    });

    // Save high-res version using generateQRCodeToFile method
    const highResPath = path.join(outputDir, 'demo-invoice-qr-highres.png');
    await client.generateQRCodeToFile(invoice, highResPath);

    console.log('✅ High resolution QR code generated (512x512)');
    console.log('   Note: Contains same FIRS-encrypted data, just higher resolution');

    // Minimal QR code
    const minimalQR = await client.generateQRCode(invoice, {
      qrOptions: {
        size: 128,
        margin: 1,
        errorCorrectionLevel: 'L'
      }
    });

    console.log('✅ Minimal QR code generated (128x128)');
    console.log('   Note: Lower error correction, same encrypted content');

    // 5. Display QR code information
    console.log('\n📊 QR Code Information:');
    console.log(`   Standard QR Data URL: ${qrCodeDataUrl.substring(0, 80)}...`);
    console.log(`   High-res QR Data URL: ${highResQR.substring(0, 80)}...`);
    console.log(`   Minimal QR Data URL: ${minimalQR.substring(0, 80)}...`);

    // 6. Save demo information
    const demoInfo = {
      timestamp: new Date().toISOString(),
      invoice: {
        number: invoice.invoiceNumber,
        supplier: supplier.party_name,
        customer: customer.party_name,
        amount: invoice.legal_monetary_total.payable_amount,
        currency: invoice.document_currency_code
      },
      qrCodes: {
        standard: {
          length: qrCodeDataUrl.length,
          preview: qrCodeDataUrl.substring(0, 100)
        },
        highRes: {
          length: highResQR.length,
          preview: highResQR.substring(0, 100)
        },
        minimal: {
          length: minimalQR.length,
          preview: minimalQR.substring(0, 100)
        }
      },
      files: {
        standardQR: 'demo-invoice-qr.png',
        highResQR: 'demo-invoice-qr-highres.png'
      }
    };

    fs.writeFileSync(
      path.join(outputDir, 'qr-demo-info.json'),
      JSON.stringify(demoInfo, null, 2)
    );

    console.log('\n📁 Demo files saved to:', outputDir);
    console.log('   • demo-invoice-qr.png (Standard QR code)');
    console.log('   • demo-invoice-qr-highres.png (High resolution QR code)');
    console.log('   • qr-demo-info.json (Demo information)');

    console.log('\n🎉 QR Code generation demo completed successfully!');
    console.log('\n💡 Usage Tips:');
    console.log('   • QR codes contain ONLY Base64 encrypted IRN data per FIRS spec');
    console.log('   • Data is encrypted using RSA-OAEP with FIRS public key');
    console.log('   • Scan with any QR code reader to see encrypted content');
    console.log('   • Use higher error correction (H) for printing/physical display');
    console.log('   • Lower error correction (L) for digital display to reduce size');
    console.log('   • All QR codes are FIRS-compliant and ready for submission');

  } catch (error) {
    console.error('\n❌ Demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run the demonstration
demonstrateQRCodeGeneration();
