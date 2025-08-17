#!/usr/bin/env node

/**
 * Simple QR Code Generation Demo
 * Direct import approach to avoid complex module resolution issues
 */

const { FIRSQRCodeGenerator } = require('../dist/crypto/firs-qrcode');
const { InvoiceBuilder } = require('../dist/builders/InvoiceBuilder');
const { IRNGenerator } = require('../dist/crypto/irn');
const fs = require('fs');
const path = require('path');

// __dirname is available in CommonJS

console.log('==========================================');
console.log('Simple FIRS QR Code Generation Demo');
console.log('==========================================');

async function simpleDemoQRCodeGeneration() {
  try {
    console.log('\n📋 Creating sample invoice...');
    
    // Create supplier and customer using FIRS format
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

    // Create line items using FIRS format
    const lineItem = {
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

    // Build invoice using InvoiceBuilder
    const invoice = new InvoiceBuilder()
      .setBusinessId("6d003c76-1d83-4a39-a4de-51bd70547aef")
      .setInvoiceNumber("SIMPLE-DEMO-2024-001")
      .setInvoiceType("381") // Commercial Invoice
      .setIssueDate(new Date())
      .setDueDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)) // 30 days from now
      .setAccountingSupplierParty(supplier)
      .setAccountingCustomerParty(customer)
      .addLineItem(lineItem)
      .setCurrency("NGN")
      .setNote("Simple demo invoice for QR code generation")
      .build();

    console.log(`✅ Invoice created: ${invoice.invoiceNumber}`);
    console.log(`   Supplier: ${supplier.party_name}`);
    console.log(`   Customer: ${customer.party_name}`);
    console.log(`   Total Amount: ₦${invoice.legal_monetary_total.payable_amount.toLocaleString()}`);

    // Generate IRN
    const irn = IRNGenerator.generateIRN(invoice);
    console.log(`   IRN: ${irn}`);

    console.log('\n🔲 Generating QR codes...');

    // Generate QR code as Data URL (contains FIRS-encrypted IRN data)
    const qrCodeDataUrl = await FIRSQRCodeGenerator.generateQRCode(invoice, irn);
    console.log(`✅ QR Code Data URL generated (${qrCodeDataUrl.length} characters)`);
    console.log(`   Preview: ${qrCodeDataUrl.substring(0, 100)}...`);
    console.log('   Content: Base64 encrypted IRN data per FIRS specification');

    // Create output directory
    const outputDir = path.join(__dirname, '../demo-output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    // Generate QR code to file
    const qrFilePath = path.join(outputDir, 'simple-demo-qr.png');
    await FIRSQRCodeGenerator.generateQRCodeToFile(invoice, irn, qrFilePath);
    console.log(`✅ QR Code saved to file: ${qrFilePath}`);

    // Generate QR code as SVG
    const svgString = await FIRSQRCodeGenerator.generateQRCodeSVG(invoice, irn);
    const svgFilePath = path.join(outputDir, 'simple-demo-qr.svg');
    fs.writeFileSync(svgFilePath, svgString);
    console.log(`✅ QR Code SVG saved: ${svgFilePath}`);

    // Generate QR code as Buffer
    const buffer = await FIRSQRCodeGenerator.generateQRCodeBuffer(invoice, irn);
    const bufferFilePath = path.join(outputDir, 'simple-demo-qr-buffer.png');
    fs.writeFileSync(bufferFilePath, buffer);
    console.log(`✅ QR Code Buffer saved: ${bufferFilePath}`);

    // Custom options QR code (high resolution with better error correction)
    const customQR = await FIRSQRCodeGenerator.generateQRCode(invoice, irn, {
      size: 512,
      margin: 4,
      errorCorrectionLevel: 'H'
    });
    console.log(`✅ Custom QR Code generated (${customQR.length} characters)`);
    console.log('   High resolution (512x512) with maximum error correction');

    // Save custom QR code to file
    const customFilePath = path.join(outputDir, 'simple-demo-qr-custom.png');
    await FIRSQRCodeGenerator.generateQRCodeToFile(invoice, irn, customFilePath, {
      size: 512,
      margin: 4,
      errorCorrectionLevel: 'H'
    });
    console.log(`✅ Custom QR Code saved: ${customFilePath}`);

    // Demonstrate FIRS workflow (step-by-step process)
    console.log('\n🔍 FIRS Workflow Demonstration:');
    const workflow = FIRSQRCodeGenerator.demonstrateFIRSWorkflow(irn);
    console.log(`   Step 1 - Base IRN: ${workflow.step1_baseIRN}`);
    console.log(`   Step 2 - Timestamp: ${workflow.step2_timestamp}`);
    console.log(`   Step 3 - IRN with Timestamp: ${workflow.step3_irnWithTimestamp}`);
    console.log(`   Step 4 - JSON Payload: {"irn": "${workflow.step4_payload.irn}", "certificate": "..."}`);
    console.log(`   Step 5 - Payload JSON: ${workflow.step5_payloadJSON.length} characters`);
    console.log(`   Step 6 - Encrypted Base64: ${workflow.step6_encryptedBase64.substring(0, 50)}...`);
    console.log(`   Step 7 - QR Code Ready: ${workflow.step7_qrCodeReady}`);
    console.log(`   Specification: ${workflow.specification}`);

    // Save workflow info
    const workflowFilePath = path.join(outputDir, 'simple-demo-workflow.json');
    fs.writeFileSync(workflowFilePath, JSON.stringify(workflow, null, 2));

    // Save demo summary
    const demoSummary = {
      timestamp: new Date().toISOString(),
      invoice: {
        number: invoice.invoiceNumber,
        supplier: supplier.party_name,
        customer: customer.party_name,
        amount: invoice.legal_monetary_total.payable_amount,
        currency: invoice.document_currency_code,
        irn: irn
      },
      qrCodes: {
        dataUrl: {
          length: qrCodeDataUrl.length,
          preview: qrCodeDataUrl.substring(0, 100)
        },
        svg: {
          length: svgString.length,
          preview: svgString.substring(0, 100)
        },
        buffer: {
          size: buffer.length
        },
        custom: {
          length: customQR.length,
          preview: customQR.substring(0, 100)
        }
      },
      files: {
        standardPNG: 'simple-demo-qr.png',
        svg: 'simple-demo-qr.svg',
        bufferPNG: 'simple-demo-qr-buffer.png',
        customPNG: 'simple-demo-qr-custom.png',
        workflow: 'simple-demo-workflow.json'
      }
    };

    const summaryFilePath = path.join(outputDir, 'simple-demo-summary.json');
    fs.writeFileSync(summaryFilePath, JSON.stringify(demoSummary, null, 2));

    console.log('\n📁 Demo files saved to:', outputDir);
    console.log('   • simple-demo-qr.png (Standard QR code)');
    console.log('   • simple-demo-qr.svg (SVG QR code)');
    console.log('   • simple-demo-qr-buffer.png (Buffer QR code)');
    console.log('   • simple-demo-qr-custom.png (Custom high-res QR code)');
    console.log('   • simple-demo-workflow.json (FIRS workflow details)');
    console.log('   • simple-demo-summary.json (Demo summary)');

    console.log('\n🎉 Simple QR Code generation demo completed successfully!');
    console.log('\n💡 Key Features Demonstrated:');
    console.log('   ✅ FIRS-compliant invoice creation');
    console.log('   ✅ IRN generation');
    console.log('   ✅ QR code generation in multiple formats (PNG, SVG, Buffer)');
    console.log('   ✅ Custom QR code options (size, margin, error correction)');
    console.log('   ✅ Complete FIRS encryption workflow demonstration');
    console.log('   ✅ File output capabilities with automatic directory creation');
    console.log('   ✅ Base64 encrypted data generation per FIRS specification');

  } catch (error) {
    console.error('\n❌ Demo failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

// Run the demonstration
simpleDemoQRCodeGeneration();
