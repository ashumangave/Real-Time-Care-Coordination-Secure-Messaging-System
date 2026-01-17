# API Usage Examples

## Authentication

### Register a User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@hospital.com",
    "password": "SecurePassword123!",
    "firstName": "John",
    "lastName": "Doe",
    "role": "clinician",
    "department": "Cardiology",
    "licenseNumber": "MD123456"
  }'
```

### Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "doctor@hospital.com",
    "password": "SecurePassword123!"
  }'
```

Response:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "email": "doctor@hospital.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "clinician"
  }
}
```

## Care Teams

### Create a Care Team

```bash
curl -X POST http://localhost:3000/api/v1/care-teams \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Cardiology Care Team",
    "description": "Care team for patient with heart condition",
    "patientId": "507f1f77bcf86cd799439011",
    "members": [
      {
        "userId": "507f1f77bcf86cd799439012",
        "role": "primary_physician"
      },
      {
        "userId": "507f1f77bcf86cd799439013",
        "role": "nurse"
      }
    ]
  }'
```

### Get All Care Teams

```bash
curl -X GET http://localhost:3000/api/v1/care-teams \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Conversations

### Create a Conversation

```bash
curl -X POST http://localhost:3000/api/v1/conversations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "type": "group",
    "participantIds": [
      "507f1f77bcf86cd799439012",
      "507f1f77bcf86cd799439013"
    ],
    "title": "Patient Care Discussion",
    "careTeamId": "507f1f77bcf86cd799439014",
    "patientId": "PAT-12345",
    "encounterId": "ENC-67890"
  }'
```

### Get All Conversations

```bash
curl -X GET http://localhost:3000/api/v1/conversations \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Messages

### Send a Message

```bash
curl -X POST http://localhost:3000/api/v1/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "conversationId": "507f1f77bcf86cd799439015",
    "content": "Patient vitals are stable. Continue monitoring.",
    "idempotencyKey": "unique-key-12345"
  }'
```

### Get Messages for a Conversation

```bash
curl -X GET "http://localhost:3000/api/v1/messages/conversation/507f1f77bcf86cd799439015?limit=50" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Mark Message as Read

```bash
curl -X PUT http://localhost:3000/api/v1/messages/507f1f77bcf86cd799439016/read \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## WebSocket Client Example (JavaScript)

```javascript
import io from 'socket.io-client';

// Connect to WebSocket server
const socket = io('http://localhost:3000/messages', {
  auth: {
    token: 'YOUR_JWT_TOKEN'
  }
});

// Connection established
socket.on('connected', (data) => {
  console.log('Connected:', data);
});

// Join a conversation
socket.emit('join_conversation', {
  conversationId: '507f1f77bcf86cd799439015'
});

// Listen for new messages
socket.on('new_message', (message) => {
  console.log('New message:', message);
  
  // Mark as delivered
  socket.emit('message_delivered', {
    messageId: message._id
  });
  
  // Mark as read when user views it
  socket.emit('message_read', {
    messageId: message._id
  });
});

// Listen for message status updates
socket.on('message_status_update', (update) => {
  console.log('Message status:', update);
});

// Handle errors
socket.on('error', (error) => {
  console.error('WebSocket error:', error);
});

// Disconnect
socket.on('disconnect', () => {
  console.log('Disconnected');
});
```

## WebSocket Client Example (TypeScript/React)

```typescript
import { useEffect, useRef } from 'react';
import io, { Socket } from 'socket.io-client';

interface Message {
  _id: string;
  content: string;
  senderId: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
}

export const useWebSocket = (token: string, conversationId: string) => {
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Connect
    socketRef.current = io('http://localhost:3000/messages', {
      auth: { token },
    });

    const socket = socketRef.current;

    // Join conversation
    socket.emit('join_conversation', { conversationId });

    // Cleanup
    return () => {
      socket.emit('leave_conversation', { conversationId });
      socket.disconnect();
    };
  }, [token, conversationId]);

  const sendMessage = (content: string) => {
    // Send via REST API, WebSocket will broadcast
    fetch('http://localhost:3000/api/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        conversationId,
        content,
      }),
    });
  };

  const markAsRead = (messageId: string) => {
    socketRef.current?.emit('message_read', { messageId });
  };

  return { sendMessage, markAsRead, socket: socketRef.current };
};
```

## Idempotency

For message sending, use an idempotency key to prevent duplicate messages:

```javascript
const idempotencyKey = `${userId}-${Date.now()}-${Math.random()}`;

fetch('http://localhost:3000/api/v1/messages', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  },
  body: JSON.stringify({
    conversationId,
    content: 'Message content',
    idempotencyKey, // Prevents duplicate if request is retried
  }),
});
```

