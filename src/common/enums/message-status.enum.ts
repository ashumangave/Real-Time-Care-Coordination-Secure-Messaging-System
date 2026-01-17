/**
 * Message delivery status lifecycle
 * Used for tracking message delivery guarantees
 */
export enum MessageStatus {
  PENDING = 'pending', // Message created but not yet sent
  SENT = 'sent', // Message sent to recipients
  DELIVERED = 'delivered', // Message delivered to recipient's device
  READ = 'read', // Message read by recipient
  FAILED = 'failed', // Delivery failed (will retry)
}

