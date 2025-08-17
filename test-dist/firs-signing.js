"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.FIRSSigner = void 0;
const forge = __importStar(require("node-forge"));
class FIRSSigner {
    constructor() {
        this.loadFIRSKeys();
    }
    /**
     * Loads FIRS public key and certificate from environment variables
     */
    loadFIRSKeys() {
        try {
            const publicKeyText = process.env.FIRS_PUBLIC_KEY;
            const certificateText = process.env.FIRS_CERTIFICATE;
            if (!publicKeyText || !certificateText) {
                throw new Error('FIRS_PUBLIC_KEY and FIRS_CERTIFICATE must be set in environment variables');
            }
            // Convert text keys to proper PEM format
            const publicKeyPem = this.formatPublicKeyToPem(publicKeyText);
            const certificatePem = this.formatCertificateToPem(certificateText);
            this.firsPublicKey = forge.pki.publicKeyFromPem(publicKeyPem);
            this.firsCertificate = certificatePem;
            console.log('✓ FIRS crypto keys loaded and formatted from environment variables');
        }
        catch (error) {
            console.error('Failed to load FIRS keys from environment:', error);
            console.error('   Make sure your keys are in the correct text format');
        }
    }
    /**
     * Signs IRN according to FIRS specification
     * Creates payload with IRN.timestamp and certificate, then encrypts with public key
     * Format: "IRN.UnixTimestamp" as per FIRS documentation
     */
    signIRN(irn, timestamp) {
        const ts = timestamp || Math.floor(Date.now() / 1000);
        const irnWithTimestamp = `${irn}.${ts}`;
        // Create payload according to FIRS specification
        // Must be JSON with both irn (including timestamp) and certificate
        const payload = {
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
     * Uses RSA-OAEP encryption as specified in the FIRS documentation
     */
    encryptPayload(payload) {
        if (!this.firsPublicKey || !this.firsCertificate) {
            throw new Error('FIRS public key and certificate must be loaded before encryption');
        }
        try {
            // Create payload string as per FIRS specification
            const payloadString = JSON.stringify(payload);
            // Encrypt using RSA-OAEP as per FIRS documentation
            const encryptedBytes = this.firsPublicKey.encrypt(payloadString, 'RSA-OAEP', {
                md: forge.md.sha256.create(),
                mgf1: {
                    md: forge.md.sha256.create()
                }
            });
            // Convert to Base64 for QR code as per FIRS specification
            const encryptedBase64 = forge.util.encode64(encryptedBytes);
            console.log('✓ Payload encrypted using FIRS RSA encryption');
            return {
                encryptedBase64,
                timestamp: Date.now()
            };
        }
        catch (error) {
            console.error('Failed to encrypt payload with FIRS RSA encryption:', error);
            throw new Error(`FIRS encryption failed: ${error}`);
        }
    }
    /**
     * Formats text public key to proper PEM format
     */
    formatPublicKeyToPem(keyText) {
        // Remove any existing PEM headers/footers and whitespace
        let cleanKey = keyText
            .replace(/-----BEGIN PUBLIC KEY-----/g, '')
            .replace(/-----END PUBLIC KEY-----/g, '')
            .replace(/-----BEGIN RSA PUBLIC KEY-----/g, '')
            .replace(/-----END RSA PUBLIC KEY-----/g, '')
            .replace(/\s/g, '');
        // Add proper line breaks every 64 characters
        const formatted = cleanKey.match(/.{1,64}/g)?.join('\n') || cleanKey;
        // Add proper PEM headers and footers
        return `-----BEGIN PUBLIC KEY-----\n${formatted}\n-----END PUBLIC KEY-----`;
    }
    /**
     * Formats text certificate to proper PEM format
     */
    formatCertificateToPem(certText) {
        // Remove any existing PEM headers/footers and whitespace
        let cleanCert = certText
            .replace(/-----BEGIN CERTIFICATE-----/g, '')
            .replace(/-----END CERTIFICATE-----/g, '')
            .replace(/\s/g, '');
        // Add proper line breaks every 64 characters
        const formatted = cleanCert.match(/.{1,64}/g)?.join('\n') || cleanCert;
        // Add proper PEM headers and footers
        return `-----BEGIN CERTIFICATE-----\n${formatted}\n-----END CERTIFICATE-----`;
    }
    /**
     * Decodes and verifies FIRS public key
     */
    static decodePublicKey(base64Key) {
        try {
            return Buffer.from(base64Key, 'base64').toString('utf8');
        }
        catch (error) {
            throw new Error(`Failed to decode public key: ${error}`);
        }
    }
    /**
     * Creates QR code data from encrypted payload
     * As per FIRS specification, QR code contains only the Base64 encrypted data
     */
    static createQRData(encryptedData) {
        return encryptedData;
    }
    /**
     * Simple method to encrypt IRN and certificate following FIRS documentation exactly
     * This matches the workflow described in the FIRS documentation
     */
    static encryptForQR(irn, certificate, publicKeyPem) {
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
            // Step 4: Load public key
            const publicKey = forge.pki.publicKeyFromPem(publicKeyPem);
            // Step 5: Encrypt using RSA-OAEP (as per FIRS documentation)
            const encryptedBytes = publicKey.encrypt(payloadString, 'RSA-OAEP', {
                md: forge.md.sha256.create(),
                mgf1: {
                    md: forge.md.sha256.create()
                }
            });
            // Step 6: Convert to Base64 for QR code
            return forge.util.encode64(encryptedBytes);
        }
        catch (error) {
            throw new Error(`Failed to encrypt for QR code: ${error}`);
        }
    }
    /**
     * Validates if a string is properly base64 encoded
     */
    static isValidBase64(str) {
        try {
            return Buffer.from(str, 'base64').toString('base64') === str;
        }
        catch (error) {
            return false;
        }
    }
    /**
     * Gets the loaded FIRS public key in PEM format
     */
    getPublicKeyPem() {
        if (!this.firsPublicKey)
            return null;
        return forge.pki.publicKeyToPem(this.firsPublicKey);
    }
    /**
     * Gets the FIRS certificate
     */
    getCertificate() {
        return this.firsCertificate || null;
    }
    /**
     * Checks if the signer is properly configured with FIRS keys
     */
    isConfigured() {
        return !!(this.firsPublicKey && this.firsCertificate);
    }
    /**
     * Demonstrates the complete FIRS signing flow according to specification
     * Returns all intermediate steps for verification
     */
    demonstrateSigningFlow(irn) {
        const timestamp = Math.floor(Date.now() / 1000);
        const irnWithTimestamp = `${irn}.${timestamp}`;
        const payload = {
            irn: irnWithTimestamp,
            certificate: this.firsCertificate || ''
        };
        const payloadJson = JSON.stringify(payload);
        const encryptionResult = this.encryptPayload(payload);
        return {
            baseIRN: irn,
            timestamp,
            irnWithTimestamp,
            payload,
            payloadJson,
            encryptedData: encryptionResult.encryptedBase64,
            qrCodeReady: encryptionResult.encryptedBase64.length > 0
        };
    }
}
exports.FIRSSigner = FIRSSigner;
