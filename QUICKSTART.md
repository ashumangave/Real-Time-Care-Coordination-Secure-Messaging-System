# Quick Start Guide

## Prerequisites

- Node.js 18+ installed
- MongoDB 5.0+ running locally or accessible
- Redis 6.0+ running locally or accessible

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```env
MONGODB_URI=mongodb://localhost:27017/care-coordination
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
```

### 3. Start MongoDB

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Windows
# Start MongoDB service from Services panel
```

### 4. Start Redis

```bash
# macOS (Homebrew)
brew services start redis

# Linux
sudo systemctl start redis

# Windows
# Download and run Redis from https://redis.io/download
```

### 5. Start the Application

```bash
# Development mode (with hot reload)
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

The application will start on `http://localhost:3000`

### 6. Access Swagger Documentation

Open your browser and navigate to:
```
http://localhost:3000/api/docs
```

## Testing the API

### 1. Register a User

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test1234!",
    "firstName": "Test",
    "lastName": "User",
    "role": "clinician"
  }'
```

### 2. Login

```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Test1234!"
  }'
```

Save the `accessToken` from the response.

### 3. Create a Care Team

```bash
curl -X POST http://localhost:3000/api/v1/care-teams \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "name": "Test Care Team",
    "patientId": "507f1f77bcf86cd799439011",
    "members": [
      {
        "userId": "507f1f77bcf86cd799439012",
        "role": "primary_physician"
      }
    ]
  }'
```

### 4. Create a Conversation

```bash
curl -X POST http://localhost:3000/api/v1/conversations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "type": "group",
    "participantIds": ["507f1f77bcf86cd799439012"],
    "title": "Test Conversation"
  }'
```

### 5. Send a Message

```bash
curl -X POST http://localhost:3000/api/v1/messages \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "conversationId": "CONVERSATION_ID_FROM_STEP_4",
    "content": "Hello, this is a test message!"
  }'
```

## Testing WebSocket

### Using Socket.IO Client

Install the Socket.IO client:

```bash
npm install socket.io-client
```

Create a test file `test-websocket.js`:

```javascript
const io = require('socket.io-client');

const socket = io('http://localhost:3000/messages', {
  auth: {
    token: 'YOUR_ACCESS_TOKEN'
  }
});

socket.on('connected', (data) => {
  console.log('Connected:', data);
  
  // Join a conversation
  socket.emit('join_conversation', {
    conversationId: 'YOUR_CONVERSATION_ID'
  });
});

socket.on('new_message', (message) => {
  console.log('New message received:', message);
  
  // Mark as delivered
  socket.emit('message_delivered', {
    messageId: message._id
  });
});

socket.on('error', (error) => {
  console.error('Error:', error);
});
```

Run it:

```bash
node test-websocket.js
```

## Common Issues

### MongoDB Connection Error

- Ensure MongoDB is running
- Check `MONGODB_URI` in `.env`
- Verify MongoDB is accessible on the specified port

### Redis Connection Error

- Ensure Redis is running
- Check `REDIS_URL` in `.env`
- Verify Redis is accessible on the specified port

### JWT Token Invalid

- Ensure `JWT_SECRET` is set in `.env`
- Token expires after 24 hours (default)
- Re-login to get a new token

### Port Already in Use

- Change `PORT` in `.env`
- Or stop the process using port 3000

## Next Steps

1. Review the [README.md](README.md) for full documentation
2. Check [ARCHITECTURE.md](ARCHITECTURE.md) for system design
3. See [API_EXAMPLES.md](API_EXAMPLES.md) for more API examples
4. Run tests: `npm run test`
5. Explore Swagger docs at `/api/docs`

## Production Deployment

For production deployment:

1. Set strong `JWT_SECRET` (min 32 characters)
2. Use MongoDB replica set
3. Configure Redis cluster
4. Set up AWS services (S3, SQS, SNS)
5. Enable encryption at rest
6. Configure CloudWatch logging
7. Set up monitoring and alerts
8. Review HIPAA compliance requirements

See [ARCHITECTURE.md](ARCHITECTURE.md) for production architecture details.

