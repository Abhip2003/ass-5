import mongoose from 'mongoose';

const MessageSchema = new mongoose.Schema({
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  encryptedContent: {
    type: String,
    required: true,
    // AES-GCM encrypted message content
  },
  encapsulatedKey: {
    type: String,
    required: true,
    // ML-KEM-768 encapsulated session key for recipient
  },
  iv: {
    type: String,
    // Initialization vector (stored in encryptedContent)
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  read: {
    type: Boolean,
    default: false
  }
});

MessageSchema.index({ sender: 1, recipient: 1, timestamp: -1 });

export default mongoose.models.Message || mongoose.model('Message', MessageSchema);