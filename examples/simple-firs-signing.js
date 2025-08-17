/**
 * Simple FIRS Signing Example
 * 
 * This example shows how to use the simplified FIRS signing implementation
 * that follows the FIRS documentation exactly without unnecessary complexity.
 */

const { FIRSSigner } = require('../dist/crypto/firs-signing.js');

// Example usage following FIRS documentation
async function simpleFIRSExample() {
  console.log('=== Simple FIRS Signing Example ===\n');

  // Method 1: Using the FIRSSigner class (with environment variables)
  console.log('Method 1: Using FIRSSigner class with environment variables');
  try {
    const signer = new FIRSSigner();
    
    if (signer.isConfigured()) {
      const irn = 'INV001-345SFG-20241011';
      const result = signer.signIRN(irn);
      
      console.log('✓ IRN signed successfully');
      console.log('  Original IRN:', irn);
      console.log('  IRN with timestamp:', result.irnWithTimestamp);
      console.log('  Encrypted data (for QR):', result.encryptedData.substring(0, 50) + '...');
      console.log('  Ready for QR code generation\n');
    } else {
      console.log('⚠️  FIRS keys not configured in environment variables\n');
    }
  } catch (error) {
    console.log('⚠️  Error with FIRSSigner:', error.message, '\n');
  }

  // Method 2: Direct encryption (if you have the keys as strings)
  console.log('Method 2: Direct encryption with keys as strings');
  try {
    // Example keys (these would come from your crypto_keys.txt file)
    const publicKeyPem = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEArSLit4moTLlWcwP8xJzE
we7dDq1t/d2/sqwPNSUjwZnQOnIZmXxMv8AD1zc1uA+guBskiPghIwzzLVarh6MJ
wDuU1H/yWaOdMONvNC/NXDrmrypNVP6rBuw/5cHDLtKhfRtbGEkRRUQx1P1QBzDK
UTii4I9rewosqT8WWA8O3EWydrylH5+riVdT5POyMcqOyaDvldjXoYvpRLydrkcA
dQjLvL4lm4MSqKNVteIGF8ei83rnrNpGxJMUFaS0zKyO0IfV4jPB+vW7r5MwsN4o
DgYTv0O9CNt7rh6Q/b/WGq0jIwXrwsrHAq8MsrQYFWBH8zfz308tV19Q3XONq2XC
0wIDAQAB
-----END PUBLIC KEY-----`;

    const certificate = "VVhrallFNVZUdDV0eUJmYWV1RmYwUXJRNEhTdXlhcU1pOGZsWF35sfhWRT0=";
    const irn = 'INV001-345SFG-20241011';

    // This is the simplest way - matches FIRS documentation exactly
    const encryptedBase64 = FIRSSigner.encryptForQR(irn, certificate, publicKeyPem);
    
    console.log('✓ Direct encryption successful');
    console.log('  IRN:', irn);
    console.log('  Encrypted Base64 (for QR):', encryptedBase64.substring(0, 50) + '...');
    console.log('  Length:', encryptedBase64.length, 'characters');
    console.log('  Ready for QR code generation');

  } catch (error) {
    console.log('⚠️  Direct encryption failed:', error.message);
  }

  // Method 3: Demonstrate complete FIRS workflow
  console.log('Method 3: Complete FIRS workflow demonstration');
  try {
    const workflowIRN = 'WORKFLOW-DEMO-20241011';
    const workflowSigner = new FIRSSigner();
    
    if (workflowSigner.isConfigured()) {
      const workflow = workflowSigner.demonstrateSigningFlow(workflowIRN);
      
      console.log('✓ Complete FIRS workflow demonstrated');
      console.log('  Step 1 - Base IRN:', workflow.baseIRN);
      console.log('  Step 2 - Timestamp:', workflow.timestamp);
      console.log('  Step 3 - IRN with Timestamp:', workflow.irnWithTimestamp);
      console.log('  Step 4 - Payload:', JSON.stringify(workflow.payload));
      console.log('  Step 5 - Payload JSON length:', workflow.payloadJson.length, 'characters');
      console.log('  Step 6 - Encrypted Base64:', workflow.encryptedData.substring(0, 50) + '...');
      console.log('  Step 7 - QR Code Ready:', workflow.qrCodeReady);
      console.log('  Note: This encrypted data is what goes directly into the QR code\n');
    } else {
      console.log('⚠️  FIRS keys not configured for workflow demonstration\n');
    }
  } catch (error) {
    console.log('⚠️  Workflow demonstration failed:', error.message, '\n');
  }

  console.log('\n=== FIRS Workflow Summary ===');
  console.log('1. Take your IRN (e.g., "INV001-345SFG-20241011")');
  console.log('2. Add Unix timestamp (e.g., "INV001-345SFG-20241011.1731618237")');
  console.log('3. Create JSON payload: {"irn": "IRN.timestamp", "certificate": "base64cert"}');
  console.log('4. Encrypt JSON with RSA-OAEP using FIRS public key');
  console.log('5. Convert encrypted bytes to Base64');
  console.log('6. Use Base64 string directly in QR code');
  console.log('7. Done! ✓');
  console.log('\n📋 Implementation Notes:');
  console.log('• The QR code contains ONLY the encrypted Base64 data');
  console.log('• No additional metadata or formatting is added');
  console.log('• This matches the FIRS specification exactly');
  console.log('• Use FIRSQRCodeGenerator.demonstrateFIRSWorkflow() for QR integration');
}

// Run the example
simpleFIRSExample().catch(console.error);
