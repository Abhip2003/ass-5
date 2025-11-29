import { NextResponse } from 'next/server';
import crypto from 'crypto';

export async function POST(request) {
  try {
    const { secretKey, encapsulatedKey } = await request.json();
    
    if (!secretKey || !encapsulatedKey) {
      return NextResponse.json(
        { error: 'Secret key and ciphertext required' },
        { status: 400 }
      );
    }

    // Validate sizes
    const secKeyBuffer = Buffer.from(secretKey, 'base64');
    const ciphertextBuffer = Buffer.from(encapsulatedKey, 'base64');
    
    if (secKeyBuffer.length !== 2400) {
      return NextResponse.json(
        { error: 'Invalid secret key size' },
        { status: 400 }
      );
    }
    if (ciphertextBuffer.length !== 1088) {
      return NextResponse.json(
        { error: 'Invalid ciphertext size' },
        { status: 400 }
      );
    }

    // Mock decapsulation (deterministic based on inputs)
    const mockSharedSecret = crypto.createHash('sha256')
      .update(Buffer.concat([secKeyBuffer.slice(0, 32), ciphertextBuffer.slice(0, 32)]))
      .digest();

    return NextResponse.json({
      sharedSecret: mockSharedSecret.toString('base64')
    });

  } catch (error) {
    console.error('Decapsulation error:', error);
    return NextResponse.json(
      { error: 'Decapsulation failed' },
      { status: 500 }
    );
  }
}