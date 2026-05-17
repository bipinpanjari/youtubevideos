import crypto from 'crypto';

/**
 * Encryption utility for storing credentials securely
 * Uses AES-256-GCM for authenticated encryption
 */

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'ai-video-maker-default-key-change-in-production';
const ALGORITHM = 'aes-256-gcm';

/**
 * Encrypt sensitive data
 */
export function encryptCredentials(data: string): string {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.substring(0, 32).padEnd(32, '0')), iv);
    
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const authTag = cipher.getAuthTag();
    
    // Return: iv.authTag.encrypted
    return `${iv.toString('hex')}.${authTag.toString('hex')}.${encrypted}`;
}

/**
 * Decrypt sensitive data
 */
export function decryptCredentials(encryptedData: string): string {
    try {
        const [ivHex, authTagHex, encrypted] = encryptedData.split('.');
        
        if (!ivHex || !authTagHex || !encrypted) {
            throw new Error('Invalid encrypted data format');
        }
        
        const iv = Buffer.from(ivHex, 'hex');
        const authTag = Buffer.from(authTagHex, 'hex');
        const decipher = crypto.createDecipheriv(ALGORITHM, Buffer.from(ENCRYPTION_KEY.substring(0, 32).padEnd(32, '0')), iv);
        
        decipher.setAuthTag(authTag);
        
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        return decrypted;
    } catch (error: any) {
        throw new Error(`Failed to decrypt credentials: ${error.message}`);
    }
}

/**
 * Hash a string (for verification)
 */
export function hashString(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
}
