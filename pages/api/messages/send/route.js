import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Message from '@/lib/models/Message';
import User from '@/lib/models/User';

export async function POST(request) {
  try {
    await connectDB();
    
    const { 
      senderId, 
      recipientId, 
      encryptedContent, 
      encapsulatedKey 
    } = await request.json();

    // Validate inputs
    if (!senderId || !recipientId || !encryptedContent || !encapsulatedKey) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Verify users exist
    const [sender, recipient] = await Promise.all([
      User.findById(senderId),
      User.findById(recipientId)
    ]);

    if (!sender || !recipient) {
      return NextResponse.json(
        { error: 'Invalid sender or recipient' },
        { status: 404 }
      );
    }

    // Save encrypted message
    const message = await Message.create({
      sender: senderId,
      recipient: recipientId,
      encryptedContent,
      encapsulatedKey
    });

    return NextResponse.json({
      success: true,
      messageId: message._id,
      timestamp: message.timestamp
    }, { status: 201 });

  } catch (error) {
    console.error('Send message error:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}