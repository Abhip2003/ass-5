import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    algorithm: 'ML-KEM-768',
    publicKeyLength: 1184,
    secretKeyLength: 2400,
    ciphertextLength: 1088,
    sharedSecretLength: 32,
    note: 'Using mock implementation for development. Replace with real liboqs for production.'
  });
}