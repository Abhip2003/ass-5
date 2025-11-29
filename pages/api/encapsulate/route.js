import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request) {
  try {
    const { publicKey, sessionKey } = await request.json();
    
    if (!publicKey) {
      return NextResponse.json(
        { error: 'Public key required' },
        { status: 400 }
      );
    }

    // Validate public key size (ML-KEM-768 = 1184 bytes)
    const keyBuffer = Buffer.from(publicKey, 'base64');
    if (keyBuffer.length !== 1184) {
      return NextResponse.json(
        { error: 'Invalid public key size' },
        { status: 400 }
      );
    }

    // Mock KEM for development
    // TODO: Replace with actual liboqs implementation
    const mockCiphertext = crypto.randomBytes(1088); // ML-KEM-768 ciphertext
    const mockSharedSecret = sessionKey 
      ? crypto.createHash('sha256').update(sessionKey).digest()
      : crypto.randomBytes(32);

    return NextResponse.json({
      encapsulatedKey: mockCiphertext.toString('base64'),
      sharedSecret: mockSharedSecret.toString('base64')
    });
    
  } catch (error) {
    console.error('Encapsulation error:', error);
    return NextResponse.json(
      { error: 'Encapsulation failed' },
      { status: 500 }
    );
  }
}