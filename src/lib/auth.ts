// import { SignJWT, jwtVerify } from 'jose'; // Wait, let's avoid external jose package if we don't have it installed!
// Web Crypto API is native and requires ZERO packages! Let's write native signature code.

const SECRET_KEY = process.env.JWT_SECRET || 'super-secret-key-change-this-in-production-123456';

// Convert secret key string to CryptoKey
async function getCryptoKey() {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(SECRET_KEY);
  return await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

// Generate a signed session token
export async function createSessionToken(expiresInMs: number = 24 * 60 * 60 * 1000): Promise<string> {
  const expiry = Date.now() + expiresInMs;
  const payload = {
    role: 'admin',
    expiry
  };
  
  const payloadStr = JSON.stringify(payload);
  const encoder = new TextEncoder();
  const data = encoder.encode(payloadStr);
  
  const key = await getCryptoKey();
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, data);
  
  // Convert signature and payload to Base64
  const signatureArray = Array.from(new Uint8Array(signatureBuffer));
  const signatureBase64 = btoa(String.fromCharCode(...signatureArray));
  const payloadBase64 = btoa(payloadStr);
  
  return `${payloadBase64}.${signatureBase64}`;
}

// Verify a signed session token
export async function verifySessionToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return false;
    
    const [payloadBase64, signatureBase64] = parts;
    const payloadStr = atob(payloadBase64);
    const payload = JSON.parse(payloadStr);
    
    // Check expiration
    if (payload.expiry < Date.now()) {
      console.warn('Admin session token expired.');
      return false;
    }
    
    // Verify signature
    const encoder = new TextEncoder();
    const data = encoder.encode(payloadStr);
    
    // Decode signature Base64 to Uint8Array
    const binarySignStr = atob(signatureBase64);
    const signatureBytes = new Uint8Array(binarySignStr.length);
    for (let i = 0; i < binarySignStr.length; i++) {
      signatureBytes[i] = binarySignStr.charCodeAt(i);
    }
    
    const key = await getCryptoKey();
    return await crypto.subtle.verify('HMAC', key, signatureBytes, data);
  } catch (error) {
    console.error('Session token verification failed:', error);
    return false;
  }
}
