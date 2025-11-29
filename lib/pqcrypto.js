// Client-side Post-Quantum Cryptography utilities

class PQCrypto {
  constructor() {
    this.algorithm = 'ML-KEM-768';
    this.symmetricAlgorithm = 'AES-256-GCM';
  }

  // Generate a random session key (classical symmetric key)
  generateSessionKey() {
    const key = new Uint8Array(32); // 256 bits
    crypto.getRandomValues(key);
    return this.arrayBufferToBase64(key);
  }

  // Encrypt data using AES-GCM with session key
  async encryptWithSessionKey(data, sessionKeyBase64) {
    try {
      const sessionKey = this.base64ToArrayBuffer(sessionKeyBase64);
      const iv = crypto.getRandomValues(new Uint8Array(12)); // GCM standard IV
      
      const key = await crypto.subtle.importKey(
        'raw',
        sessionKey,
        { name: 'AES-GCM' },
        false,
        ['encrypt']
      );

      const encoder = new TextEncoder();
      const dataBuffer = encoder.encode(data);

      const encrypted = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        dataBuffer
      );

      // Combine IV + ciphertext
      const combined = new Uint8Array(iv.length + encrypted.byteLength);
      combined.set(iv);
      combined.set(new Uint8Array(encrypted), iv.length);

      return this.arrayBufferToBase64(combined);
    } catch (error) {
      console.error('Encryption error:', error);
      throw error;
    }
  }

  // Decrypt data using AES-GCM with session key
  async decryptWithSessionKey(encryptedBase64, sessionKeyBase64) {
    try {
      const sessionKey = this.base64ToArrayBuffer(sessionKeyBase64);
      const combined = this.base64ToArrayBuffer(encryptedBase64);
      
      // Extract IV and ciphertext
      const iv = combined.slice(0, 12);
      const ciphertext = combined.slice(12);

      const key = await crypto.subtle.importKey(
        'raw',
        sessionKey,
        { name: 'AES-GCM' },
        false,
        ['decrypt']
      );

      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        ciphertext
      );

      const decoder = new TextDecoder();
      return decoder.decode(decrypted);
    } catch (error) {
      console.error('Decryption error:', error);
      throw error;
    }
  }

  // Call server API to encapsulate session key with recipient's PQ public key
  async encapsulateSessionKey(recipientPublicKey, sessionKey) {
    try {
      const response = await fetch('/api/kem/encapsulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publicKey: recipientPublicKey,
          sessionKey: sessionKey
        })
      });

      if (!response.ok) {
        throw new Error('Encapsulation failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Encapsulation error:', error);
      throw error;
    }
  }

  // Call server API to decapsulate session key with own PQ secret key
  async decapsulateSessionKey(secretKey, encapsulatedKey) {
    try {
      const response = await fetch('/api/kem/decapsulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secretKey: secretKey,
          encapsulatedKey: encapsulatedKey
        })
      });

      if (!response.ok) {
        throw new Error('Decapsulation failed');
      }

      return await response.json();
    } catch (error) {
      console.error('Decapsulation error:', error);
      throw error;
    }
  }

  // Helper: ArrayBuffer to Base64
  arrayBufferToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  // Helper: Base64 to ArrayBuffer
  base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  // Read key file (for uploading public key during registration)
  async readKeyFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const arrayBuffer = e.target.result;
        const base64 = this.arrayBufferToBase64(arrayBuffer);
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
  }
}

export default new PQCrypto();