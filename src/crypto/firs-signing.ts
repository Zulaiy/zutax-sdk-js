import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import forge from 'node-forge';

export interface FIRSSigningPayload {
  irn: string;
  certificate: string;
}

export interface FIRSEncryptionResult {
  encryptedBase64: string;
  timestamp: number;
}

export interface FIRSSigningResult {
  encryptedData: string;  // Base64 encoded encrypted data
  encryptionResult: FIRSEncryptionResult;
  timestamp: number;
  irnWithTimestamp: string;
}

export class FIRSSigner {
  private firsPublicKey?: any; // Use any for forge public key to avoid typing issues
  private firsCertificate?: string;

  constructor() {
    this.loadFIRSKeys();
  }

  /**
   * Loads FIRS public key and certificate from environment variables or key file
   */
  private loadFIRSKeys(): void {
    try {
      // First try environment variables
      const publicKeyText = process.env.FIRS_PUBLIC_KEY;
      const certificateText = process.env.FIRS_CERTIFICATE;

      if (publicKeyText && certificateText) {
        // FIRS_PUBLIC_KEY is Base64-encoded PEM, so decode it first
        const publicKeyPem = Buffer.from(publicKeyText, 'base64').toString('utf8');
        // FIRS_CERTIFICATE is Base64-encoded certificate data
        const certificateBase64 = certificateText;
        
        this.firsPublicKey = forge.pki.publicKeyFromPem(publicKeyPem);
        this.firsCertificate = certificateBase64;
        console.log('✓ FIRS crypto keys loaded from environment variables');
        return;
      }

      // Fallback: try to load from key file
      const keyFilePath = path.resolve('../../FIRS_e-invoice-ZULAIY TECHNOLOGIES LTD_cryptographic_key.txt');
      if (fs.existsSync(keyFilePath)) {
        const keyFileContent = fs.readFileSync(keyFilePath, 'utf8');
        const keysJson = JSON.parse(keyFileContent);
        
        const publicKeyPem = Buffer.from(keysJson.public_key, 'base64').toString('utf8');
        const certificateBase64 = keysJson.certificate;
        
        this.firsPublicKey = forge.pki.publicKeyFromPem(publicKeyPem);
        this.firsCertificate = certificateBase64;
        console.log('✓ FIRS crypto keys loaded from key file');
        return;
      }

      throw new Error('FIRS keys not found. Set FIRS_PUBLIC_KEY and FIRS_CERTIFICATE environment variables or ensure key file exists.');
    } catch (error) {
      console.error('Failed to load FIRS keys:', error);
      console.error('   Make sure your keys are in the correct Base64 format');
    }
  }

  /**
   * Signs IRN according to FIRS specification
   * Creates payload with IRN.timestamp and certificate, then encrypts with public key
   * Format: "IRN.UnixTimestamp" as per FIRS documentation
   */
  signIRN(irn: string, timestamp?: number): FIRSSigningResult {
    const ts = timestamp || Math.floor(Date.now() / 1000);
    const irnWithTimestamp = `${irn}.${ts}`;

    // Create payload according to FIRS specification
    // Must be JSON with both irn (including timestamp) and certificate
    const payload: FIRSSigningPayload = {
      irn: irnWithTimestamp,
      certificate: this.firsCertificate || ''
    };

    // Encrypt the payload using hybrid encryption
    const encryptionResult = this.encryptPayload(payload);

    return {
      encryptedData: encryptionResult.encryptedBase64,
      encryptionResult,
      timestamp: ts,
      irnWithTimestamp
    };
  }

  /**
   * Encrypts payload using RSA encryption as per FIRS specification
   * According to FIRS spec: JSON payload with IRN.timestamp and certificate
   * Uses RSA-PKCS1 padding to match the working implementation
   */
  private encryptPayload(payload: FIRSSigningPayload): FIRSEncryptionResult {
    if (!this.firsPublicKey || !this.firsCertificate) {
      throw new Error('FIRS public key and certificate must be loaded before encryption');
    }

    try {
      // Create payload string as per FIRS specification
      const payloadString = JSON.stringify(payload);

      // Get PEM format of the public key for crypto module
      const publicKeyPem = forge.pki.publicKeyToPem(this.firsPublicKey);

      // Encrypt using Node.js crypto module with PKCS1 padding (matches working code)
      const encryptedBuffer = crypto.publicEncrypt(
        {
          key: publicKeyPem,
          padding: crypto.constants.RSA_PKCS1_PADDING
        },
        Buffer.from(payloadString)
      );

      // Convert to Base64 for QR code as per FIRS specification
      const encryptedBase64 = encryptedBuffer.toString('base64');

      console.log('✓ Payload encrypted using FIRS RSA encryption (PKCS1)');
      return {
        encryptedBase64,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Failed to encrypt payload with FIRS RSA encryption:', error);
      throw new Error(`FIRS encryption failed: ${error}`);
    }
  }



  /**
   * Decodes and verifies FIRS public key
   */
  static decodePublicKey(base64Key: string): string {
    try {
      return Buffer.from(base64Key, 'base64').toString('utf8');
    } catch (error) {
      throw new Error(`Failed to decode public key: ${error}`);
    }
  }

  /**
   * Creates QR code data from encrypted payload
   * As per FIRS specification, QR code contains only the Base64 encrypted data
   */
  static createQRData(encryptedData: string): string {
    return encryptedData;
  }

  /**
   * Simple method to encrypt IRN and certificate following FIRS documentation exactly
   * This matches the workflow described in the FIRS documentation
   */
  static encryptForQR(irn: string, certificate: string, publicKeyInput: string): string {
    try {
      // Step 1: Add timestamp to IRN (FIRS requirement)
      const timestamp = Math.floor(Date.now() / 1000);
      const irnWithTimestamp = `${irn}.${timestamp}`;

      // Step 2: Create payload as per FIRS specification
      const payload = {
        irn: irnWithTimestamp,
        certificate: certificate
      };

      // Step 3: Convert to JSON string
      const payloadString = JSON.stringify(payload);

      // Step 4: Handle public key input - could be Base64-encoded PEM or direct PEM
      let publicKeyPem: string;
      if (publicKeyInput.includes('-----BEGIN PUBLIC KEY-----')) {
        // Already in PEM format
        publicKeyPem = publicKeyInput;
      } else {
        // Assume it's Base64-encoded PEM, decode it
        publicKeyPem = Buffer.from(publicKeyInput, 'base64').toString('utf8');
      }

      // Step 5: Encrypt using Node.js crypto with PKCS1 padding (matches working code)
      const encryptedBuffer = crypto.publicEncrypt(
        {
          key: publicKeyPem,
          padding: crypto.constants.RSA_PKCS1_PADDING
        },
        Buffer.from(payloadString)
      );

      // Step 6: Convert to Base64 for QR code
      return encryptedBuffer.toString('base64');
    } catch (error) {
      throw new Error(`Failed to encrypt for QR code: ${error}`);
    }
  }

  /**
   * Validates if a string is properly base64 encoded
   */
  static isValidBase64(str: string): boolean {
    try {
      return Buffer.from(str, 'base64').toString('base64') === str;
    } catch (error) {
      return false;
    }
  }

  /**
   * Gets the loaded FIRS public key in PEM format
   */
  getPublicKeyPem(): string | null {
    if (!this.firsPublicKey) return null;
    return forge.pki.publicKeyToPem(this.firsPublicKey);
  }

  /**
   * Gets the FIRS certificate
   */
  getCertificate(): string | null {
    return this.firsCertificate || null;
  }

  /**
   * Checks if the signer is properly configured with FIRS keys
   */
  isConfigured(): boolean {
    return !!(this.firsPublicKey && this.firsCertificate);
  }

  /**
   * Demonstrates the complete FIRS signing flow according to specification
   * Returns all intermediate steps for verification
   */
  demonstrateSigningFlow(irn: string): {
    baseIRN: string;
    timestamp: number;
    irnWithTimestamp: string;
    payload: FIRSSigningPayload;
    payloadJson: string;
    encryptedData: string;
    qrCodeReady: boolean;
  } {
    const timestamp = Math.floor(Date.now() / 1000);
    const irnWithTimestamp = `${irn}.${timestamp}`;
    
    const payload: FIRSSigningPayload = {
      irn: irnWithTimestamp,
      certificate: this.firsCertificate || ''
    };
    
    const payloadJson = JSON.stringify(payload);
    const encryptionResult = this.encryptPayload(payload);
    
    return {
      baseIRN: irn,
      timestamp,
      irnWithTimestamp: irnWithTimestamp,
      payload,
      payloadJson,
      encryptedData: encryptionResult.encryptedBase64,
      qrCodeReady: encryptionResult.encryptedBase64.length > 0
    };
  }
}