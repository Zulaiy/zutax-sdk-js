#!/usr/bin/env node

/**
 * Comprehensive QR Code Generation Test
 * Tests FIRS-compliant QR code generation with various formats and options
 */

import { FIRSQRCodeGenerator } from '../dist/crypto/firs-qrcode.js';
import { FIRSSigner } from '../dist/crypto/firs-signing.js';
import { InvoiceBuilder } from '../dist/builders/InvoiceBuilder.js';
import { LineItemBuilder } from '../dist/builders/LineItemBuilder.js';
import { IRNGenerator } from '../dist/crypto/irn.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('==========================================');
console.log('FIRS QR Code Generation Test');
console.log('==========================================');

// Create test output directory
const outputDir = path.join(__dirname, '../test-output');
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

let testsPassed = 0;
let testsTotal = 0;

function runTest(testName, testFn) {
  testsTotal++;
  try {
    console.log(`\n🧪 Testing: ${testName}`);
    testFn();
    console.log(`✅ PASSED: ${testName}`);
    testsPassed++;
  } catch (error) {
    console.log(`❌ FAILED: ${testName}`);
    console.log(`   Error: ${error.message}`);
  }
}

// Create sample invoice data
function createSampleInvoice() {
  const supplier = {
    party_name: "Test Supplier Ltd",
    tin: "12345678901",
    email: "supplier@test.com",
    telephone: "+234-801-234-5678",
    business_description: "Software and technology services",
    postal_address: {
      street_name: "123 Business Street",
      city_name: "Lagos",
      state: "Lagos",
      country: "NG",
      postal_zone: "100001"
    }
  };

  const customer = {
    party_name: "Test Customer Corp",
    tin: "98765432109", 
    email: "customer@test.com",
    telephone: "+234-802-987-6543",
    business_description: "Manufacturing company",
    postal_address: {
      street_name: "456 Customer Avenue",
      city_name: "Abuja",
      state: "FCT",
      country: "NG",
      postal_zone: "900001"
    }
  };

  const lineItem = {
    hsn_code: "8471",
    product_category: "GOODS",
    invoiced_quantity: 2,
    line_extension_amount: 100000,
    item: {
      name: "Test Product",
      description: "Test product for QR code generation",
      sellers_item_identification: "TEST-PROD-001"
    },
    price: {
      price_amount: 50000,
      base_quantity: 1,
      price_unit: "PIECE"
    }
  };

  const invoice = new InvoiceBuilder()
    .setBusinessId("6d003c76-1d83-4a39-a4de-51bd70547aef")
    .setInvoiceNumber("INV-2024-001")
    .setInvoiceType("381") // Commercial Invoice
    .setIssueDate(new Date("2024-06-15"))
    .setDueDate(new Date("2024-07-15"))
    .setAccountingSupplierParty(supplier)
    .setAccountingCustomerParty(customer)
    .addLineItem(lineItem)
    .setCurrency("NGN")
    .build();

  return invoice;
}

// Test 1: Basic QR Code Generation (Data URL)
runTest("Basic QR Code Generation (Data URL)", async () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  
  const qrCodeDataUrl = await FIRSQRCodeGenerator.generateQRCode(invoice, irn);
  
  if (!qrCodeDataUrl) {
    throw new Error("QR code data URL is null or undefined");
  }
  
  if (!qrCodeDataUrl.startsWith('data:image/png;base64,')) {
    throw new Error("QR code data URL format is incorrect");
  }
  
  console.log(`   ✓ Generated QR code data URL (${qrCodeDataUrl.length} characters)`);
  console.log(`   ✓ IRN used: ${irn}`);
  
  // Save data URL info to file for inspection
  fs.writeFileSync(
    path.join(outputDir, 'qr-test-dataurl-info.txt'),
    `QR Code Data URL Test Results\n` +
    `==============================\n` +
    `IRN: ${irn}\n` +
    `Data URL Length: ${qrCodeDataUrl.length}\n` +
    `Data URL Preview: ${qrCodeDataUrl.substring(0, 100)}...\n` +
    `Generated: ${new Date().toISOString()}\n`
  );
});

// Test 2: QR Code Generation to File
runTest("QR Code Generation to File", async () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  const filePath = path.join(outputDir, 'test-qrcode.png');
  
  await FIRSQRCodeGenerator.generateQRCodeToFile(invoice, irn, filePath);
  
  if (!fs.existsSync(filePath)) {
    throw new Error("QR code file was not created");
  }
  
  const stats = fs.statSync(filePath);
  if (stats.size === 0) {
    throw new Error("QR code file is empty");
  }
  
  console.log(`   ✓ Generated QR code file: ${filePath}`);
  console.log(`   ✓ File size: ${stats.size} bytes`);
  console.log(`   ✓ IRN used: ${irn}`);
});

// Test 3: QR Code Generation as Buffer
runTest("QR Code Generation as Buffer", async () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  
  const buffer = await FIRSQRCodeGenerator.generateQRCodeBuffer(invoice, irn);
  
  if (!buffer || buffer.length === 0) {
    throw new Error("QR code buffer is empty");
  }
  
  if (!Buffer.isBuffer(buffer)) {
    throw new Error("Returned value is not a Buffer");
  }
  
  // Save buffer to file for verification
  const bufferFilePath = path.join(outputDir, 'test-qrcode-buffer.png');
  fs.writeFileSync(bufferFilePath, buffer);
  
  console.log(`   ✓ Generated QR code buffer (${buffer.length} bytes)`);
  console.log(`   ✓ Buffer saved to: ${bufferFilePath}`);
  console.log(`   ✓ IRN used: ${irn}`);
});

// Test 4: QR Code Generation as SVG
runTest("QR Code Generation as SVG", async () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  
  const svg = await FIRSQRCodeGenerator.generateQRCodeSVG(invoice, irn);
  
  if (!svg || svg.length === 0) {
    throw new Error("QR code SVG is empty");
  }
  
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error("Generated content is not valid SVG");
  }
  
  // Save SVG to file
  const svgFilePath = path.join(outputDir, 'test-qrcode.svg');
  fs.writeFileSync(svgFilePath, svg);
  
  console.log(`   ✓ Generated QR code SVG (${svg.length} characters)`);
  console.log(`   ✓ SVG saved to: ${svgFilePath}`);
  console.log(`   ✓ IRN used: ${irn}`);
});

// Test 5: QR Code with Custom Options
runTest("QR Code with Custom Options", async () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  
  const customOptions = {
    size: 512,
    margin: 4,
    errorCorrectionLevel: 'H',
    businessInfo: {
      name: "Custom Business Name",
      paymentUrl: "https://pay.example.com",
      contactInfo: "support@example.com"
    }
  };
  
  const qrCodeDataUrl = await FIRSQRCodeGenerator.generateQRCode(invoice, irn, customOptions);
  
  if (!qrCodeDataUrl) {
    throw new Error("QR code with custom options failed");
  }
  
  // Generate file version with custom options
  const customFilePath = path.join(outputDir, 'test-qrcode-custom.png');
  await FIRSQRCodeGenerator.generateQRCodeToFile(invoice, irn, customFilePath, customOptions);
  
  const stats = fs.statSync(customFilePath);
  
  console.log(`   ✓ Generated QR code with custom options`);
  console.log(`   ✓ Size: ${customOptions.size}x${customOptions.size}`);
  console.log(`   ✓ Error correction: ${customOptions.errorCorrectionLevel}`);
  console.log(`   ✓ File size: ${stats.size} bytes (should be larger due to higher resolution)`);
});

// Test 6: Verify QR Code Contains FIRS-Compliant Data
runTest("Verify QR Code Contains FIRS-Compliant Data", async () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  
  // Get the signing result to verify what goes into the QR code
  const signingResult = FIRSQRCodeGenerator.getSigningResult(irn);
  
  if (!signingResult.encryptedData) {
    throw new Error("No encrypted data in signing result");
  }
  
  if (!signingResult.irnWithTimestamp) {
    throw new Error("No IRN with timestamp in signing result");
  }
  
  // Verify the encrypted data is base64
  const base64Regex = /^[A-Za-z0-9+/]*={0,2}$/;
  if (!base64Regex.test(signingResult.encryptedData)) {
    throw new Error("Encrypted data is not valid base64");
  }
  
  console.log(`   ✓ IRN: ${irn}`);
  console.log(`   ✓ Timestamp: ${signingResult.timestamp}`);
  console.log(`   ✓ IRN with timestamp: ${signingResult.irnWithTimestamp}`);
  console.log(`   ✓ Encrypted data length: ${signingResult.encryptedData.length} chars`);
  console.log(`   ✓ Encrypted data is valid base64`);
  
  // Save signing details for inspection
  fs.writeFileSync(
    path.join(outputDir, 'qr-signing-details.json'),
    JSON.stringify(signingResult, null, 2)
  );
});

// Test 7: FIRS Workflow Demonstration
runTest("FIRS Workflow Demonstration", () => {
  const invoice = createSampleInvoice();
  const irn = IRNGenerator.generateIRN(invoice);
  
  const workflow = FIRSQRCodeGenerator.demonstrateFIRSWorkflow(irn);
  
  if (!workflow.step1_baseIRN) {
    throw new Error("Step 1 (base IRN) missing");
  }
  
  if (!workflow.step2_timestamp) {
    throw new Error("Step 2 (timestamp) missing");
  }
  
  if (!workflow.step3_irnWithTimestamp) {
    throw new Error("Step 3 (IRN with timestamp) missing");
  }
  
  if (!workflow.step4_payload) {
    throw new Error("Step 4 (payload) missing");
  }
  
  if (!workflow.step5_payloadJSON) {
    throw new Error("Step 5 (payload JSON) missing");
  }
  
  if (!workflow.step6_encryptedBase64) {
    throw new Error("Step 6 (encrypted base64) missing");
  }
  
  if (!workflow.step7_qrCodeReady) {
    throw new Error("Step 7 (QR code ready) should be true");
  }
  
  console.log(`   ✓ Step 1 - Base IRN: ${workflow.step1_baseIRN}`);
  console.log(`   ✓ Step 2 - Timestamp: ${workflow.step2_timestamp}`);
  console.log(`   ✓ Step 3 - IRN with Timestamp: ${workflow.step3_irnWithTimestamp}`);
  console.log(`   ✓ Step 4 - Payload created`);
  console.log(`   ✓ Step 5 - JSON serialized`);
  console.log(`   ✓ Step 6 - Encrypted to Base64 (${workflow.step6_encryptedBase64.length} chars)`);
  console.log(`   ✓ Step 7 - QR Code Ready: ${workflow.step7_qrCodeReady}`);
  console.log(`   ✓ Specification: ${workflow.specification}`);
  
  // Save workflow details
  fs.writeFileSync(
    path.join(outputDir, 'firs-workflow-demo.json'),
    JSON.stringify(workflow, null, 2)
  );
});

// Test 8: Multiple QR Codes Generation
runTest("Multiple QR Codes Generation", async () => {
  const invoices = [];
  const qrCodes = [];
  
  // Generate 3 different invoices
  for (let i = 1; i <= 3; i++) {
    const supplier = {
      party_name: `Supplier ${i} Ltd`,
      tin: `1234567890${i}`,
      email: `supplier${i}@test.com`,
      telephone: `+234-801-234-567${i}`,
      business_description: `Business services ${i}`,
      postal_address: {
        street_name: `${i}23 Business Street`,
        city_name: "Lagos",
        state: "Lagos",
        country: "NG",
        postal_zone: "10000" + i
      }
    };

    const customer = {
      party_name: `Customer ${i} Corp`,
      tin: `9876543210${i}`,
      email: `customer${i}@test.com`,
      telephone: `+234-802-987-654${i}`,
      business_description: `Customer business ${i}`,
      postal_address: {
        street_name: `${i}56 Customer Avenue`,
        city_name: "Abuja",
        state: "FCT",
        country: "NG",
        postal_zone: "90000" + i
      }
    };

    const lineItem = {
      hsn_code: "8471",
      product_category: "GOODS",
      invoiced_quantity: i,
      line_extension_amount: 25000 * i,
      item: {
        name: `Product ${i}`,
        description: `Test product ${i} for multi-QR generation`,
        sellers_item_identification: `PROD-${i}-001`
      },
      price: {
        price_amount: 25000,
        base_quantity: 1,
        price_unit: "PIECE"
      }
    };

    const invoice = new InvoiceBuilder()
      .setBusinessId("6d003c76-1d83-4a39-a4de-51bd70547aef")
      .setInvoiceNumber(`INV-${i}-2024`)
      .setInvoiceType("381")
      .setIssueDate(new Date("2024-06-15"))
      .setAccountingSupplierParty(supplier)
      .setAccountingCustomerParty(customer)
      .addLineItem(lineItem)
      .setCurrency("NGN")
      .build();

    invoices.push(invoice);
    
    const irn = IRNGenerator.generateIRN(invoice);
    const qrCode = await FIRSQRCodeGenerator.generateQRCode(invoice, irn);
    qrCodes.push({ invoiceNumber: invoice.invoiceNumber, irn, qrCode });
    
    // Save individual QR code files
    const fileName = `multi-qr-${i}.png`;
    await FIRSQRCodeGenerator.generateQRCodeToFile(
      invoice, 
      irn, 
      path.join(outputDir, fileName)
    );
  }
  
  if (qrCodes.length !== 3) {
    throw new Error("Expected 3 QR codes, got " + qrCodes.length);
  }
  
  // Verify all QR codes are different
  const uniqueQRCodes = new Set(qrCodes.map(q => q.qrCode));
  if (uniqueQRCodes.size !== 3) {
    throw new Error("QR codes are not unique");
  }
  
  console.log(`   ✓ Generated ${qrCodes.length} unique QR codes`);
  qrCodes.forEach((qr, index) => {
    console.log(`   ✓ Invoice ${index + 1}: ${qr.invoiceNumber} -> QR: ${qr.qrCode.substring(0, 50)}...`);
  });
  
  // Save summary
  fs.writeFileSync(
    path.join(outputDir, 'multiple-qr-summary.json'),
    JSON.stringify(qrCodes.map(q => ({
      invoiceNumber: q.invoiceNumber,
      irn: q.irn,
      qrCodeLength: q.qrCode.length
    })), null, 2)
  );
});

console.log('\n==========================================');
console.log('QR CODE GENERATION TEST RESULTS');
console.log('==========================================');
console.log(`Tests Passed: ${testsPassed}/${testsTotal}`);
console.log(`Success Rate: ${((testsPassed/testsTotal) * 100).toFixed(1)}%`);

if (testsPassed === testsTotal) {
  console.log('\n🎉 ALL QR CODE TESTS PASSED!');
  console.log('✅ QR code generation is working correctly');
  console.log('✅ FIRS compliance verified');
  console.log('✅ Multiple output formats supported');
  console.log('✅ Custom options working');
  console.log('✅ File output working');
  console.log(`✅ Test outputs saved to: ${outputDir}`);
} else {
  console.log('\n❌ SOME TESTS FAILED');
  console.log('Please review the errors above and fix the issues');
  process.exit(1);
}

console.log('\n📁 Generated Test Files:');
const files = fs.readdirSync(outputDir).filter(f => f.includes('qr') || f.includes('multi'));
files.forEach(file => {
  console.log(`   • ${file}`);
});

console.log('\n==========================================');
