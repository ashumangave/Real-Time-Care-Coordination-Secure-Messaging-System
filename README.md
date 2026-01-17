# Real-Time Care Coordination & Secure Messaging System

A production-grade backend system for secure healthcare communication and care coordination, built with NestJS, MongoDB, Redis, and WebSockets.

## 🏥 Overview

This system enables secure, real-time communication between:
- **Patients** - Access their care team conversations
- **Clinicians** - Doctors and nurses coordinating patient care
- **Care Coordinators** - Managing care teams and workflows
- **Admin Staff** - System administration

### Key Features

- ✅ **Secure 1:1 and Group Messaging** - HIPAA-compliant messaging
- ✅ **Real-Time Delivery** - WebSocket-based instant messaging
- ✅ **Message Read Receipts** - Track message delivery and read status
- ✅ **Patient-Contextual Conversations** - Link messages to encounters
- ✅ **Role-Based Access Control** - Granular permissions (Patient, Clinician, Coordinator, Admin)
- ✅ **Care Team Management** - Create and manage care teams
- ✅ **Event-Based Alerts** - Trigger alerts for patient events
- ✅ **Message Retention** - Soft deletion with audit trails
- ✅ **Full Audit Logging** - HIPAA-compliant audit logs

## 🏗️ Architecture

### Technology Stack

- **Framework**: NestJS (Node.js/TypeScript)
- **Database**: MongoDB (with transactions for replica sets)
- **Cache/Pub-Sub**: Redis
- **Real-Time**: Socket.IO (WebSockets)
- **Authentication**: JWT (Passport.js)
- **Documentation**: Swagger/OpenAPI
- **Cloud**: AWS-ready (ECS/Lambda, SQS, SNS, CloudWatch)

### System Architecture

```
┌─────────────┐
│   Client    │
│  (Web/Mobile)│
└──────┬──────┘
       │
       │ HTTPS/WSS
       │
┌──────▼─────────────────────────────────────┐
│         NestJS Application                  │
│  ┌──────────────────────────────────────┐   │
│  │  REST API (Controllers)              │   │
│  │  - Auth, Care Teams, Conversations  │   │
│  └──────────────────────────────────────┘   │
│  ┌──────────────────────────────────────┐   │
│  │  WebSocket Gateway                   │   │
│  │  - Real-time messaging               │   │
│  │  - Read receipts                     │   │
│  └──────────────────────────────────────┘   │
│  ┌──────────────────────────────────────┐   │
│  │  Services Layer                      │   │
│  │  - Business logic                    │   │
│  │  - Message delivery                  │   │
│  └──────────────────────────────────────┘   │
│  ┌──────────────────────────────────────┐   │
│  │  Audit Logging                       │   │
│  │  - HIPAA compliance                  │   │
│  └──────────────────────────────────────┘   │
└──────┬──────────────────────────────────────┘
       │
       ├──────────────┬──────────────┐
       │              │              │
┌──────▼──────┐ ┌─────▼─────┐ ┌─────▼─────┐
│  MongoDB    │ │   Redis   │ │   AWS     │
│  (Primary)  │ │ (Cache +  │ │ Services  │
│             │ │  Pub/Sub) │ │           │
└─────────────┘ └───────────┘ └───────────┘
```

### Database Schema

#### Users
- Email, password hash, role, profile information
- Indexed on: email, role, patientId

#### Conversations
- Type (1:1 or group), participants, care team link
- Indexed on: participants, type, careTeamId, patientId

#### Messages
- Content, sender, delivery status per recipient
- Indexed on: conversationId, senderId, status

#### Care Teams
- Patient, members with roles
- Indexed on: patientId, members.userId

#### Audit Logs
- All user actions with timestamps
- Indexed on: userId, resourceType, timestamp

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- MongoDB 5.0+ (replica set recommended for production)
- Redis 6.0+

### Installation

1. **Clone and install dependencies:**
```bash
npm install
```

2. **Set up environment variables:**
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Start MongoDB and Redis:**
```bash
# MongoDB
mongod --replSet rs0  # For replica set (production)

# Redis
redis-server
```

4. **Run the application:**
```bash
# Development
npm run start:dev

# Production
npm run build
npm run start:prod
```

5. **Access Swagger documentation:**
```
http://localhost:3000/api/docs
```

## 📡 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login and get JWT token

### Care Teams
- `POST /api/v1/care-teams` - Create care team
- `GET /api/v1/care-teams` - List user's care teams
- `GET /api/v1/care-teams/:id` - Get care team details
- `PUT /api/v1/care-teams/:id` - Update care team
- `POST /api/v1/care-teams/:id/members` - Add member
- `DELETE /api/v1/care-teams/:id/members/:memberId` - Remove member

### Conversations
- `POST /api/v1/conversations` - Create conversation
- `GET /api/v1/conversations` - List user's conversations
- `GET /api/v1/conversations/:id` - Get conversation details
- `PUT /api/v1/conversations/:id/archive` - Archive conversation
- `DELETE /api/v1/conversations/:id` - Soft delete conversation

### Messages
- `POST /api/v1/messages` - Send message
- `GET /api/v1/messages/conversation/:conversationId` - Get messages
- `GET /api/v1/messages/:id` - Get message details
- `PUT /api/v1/messages/:id/read` - Mark as read
- `DELETE /api/v1/messages/:id` - Soft delete message

## 🔌 WebSocket Events

### Client → Server

**Connection:**
```javascript
const socket = io('http://localhost:3000/messages', {
  auth: { token: 'your-jwt-token' }
});
```

**Events:**
- `join_conversation` - Join a conversation room
  ```javascript
  socket.emit('join_conversation', { conversationId: '...' });
  ```
- `leave_conversation` - Leave a conversation room
- `message_delivered` - Mark message as delivered
  ```javascript
  socket.emit('message_delivered', { messageId: '...' });
  ```
- `message_read` - Mark message as read
  ```javascript
  socket.emit('message_read', { messageId: '...' });
  ```

### Server → Client

- `connected` - Connection established
- `new_message` - New message received
- `message_status_update` - Delivery/read status updated
- `error` - Error occurred

## 🔒 Security & HIPAA Compliance

### Security Measures

1. **Encryption**
   - TLS/SSL for data in transit
   - Encryption at rest (MongoDB encryption, S3 encryption)
   - Password hashing with bcrypt (12 rounds)

2. **Authentication & Authorization**
   - JWT-based authentication
   - Role-based access control (RBAC)
   - WebSocket connection authentication

3. **Audit Logging**
   - All user actions logged
   - Immutable audit trail
   - IP address and user agent tracking

4. **Data Protection**
   - Soft deletion (data retention)
   - Access controls per resource
   - Patient data isolation

### HIPAA Considerations

- ✅ **Access Controls** - Role-based permissions
- ✅ **Audit Logs** - Complete action history
- ✅ **Encryption** - In transit and at rest
- ✅ **Data Integrity** - Message immutability
- ✅ **User Authentication** - Strong password requirements

**Note**: This system provides the technical foundation for HIPAA compliance. Additional organizational policies, Business Associate Agreements (BAAs), and compliance reviews are required for full HIPAA compliance.

## 📊 Scaling Strategy

### Horizontal Scaling

1. **Stateless Application**
   - JWT tokens (no server-side sessions)
   - Redis for shared state

2. **Load Balancing**
   - Multiple NestJS instances behind load balancer
   - Sticky sessions for WebSocket (or use Redis adapter)

3. **Database Scaling**
   - MongoDB replica set
   - Read replicas for queries
   - Sharding for very large datasets

4. **Message Distribution**
   - Redis pub/sub for cross-instance messaging
   - SQS for reliable message queuing (production)

5. **Caching**
   - Redis for frequently accessed data
   - User sessions, conversation metadata

### Production Deployment (AWS)

```
┌─────────────┐
│ API Gateway │
└──────┬──────┘
       │
┌──────▼─────────────────┐
│   ECS/Lambda            │
│   (NestJS Instances)    │
└──────┬──────────────────┘
       │
   ┌───┴───┬──────────┬──────────┐
   │       │          │          │
┌──▼──┐ ┌──▼──┐  ┌───▼───┐  ┌───▼───┐
│ RDS │ │Redis│  │  SQS  │  │  SNS  │
│(Mongo│ │     │  │       │  │       │
│ Atlas)│ └────┘  └───────┘  └───────┘
└──────┘
```

## 🧪 Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Coverage
npm run test:cov
```

## 📝 Environment Variables

See `.env.example` for all configuration options.

Key variables:
- `MONGODB_URI` - MongoDB connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - Secret for JWT signing (min 32 chars)
- `PORT` - Server port (default: 3000)

## 📚 Code Structure

```
src/
├── auth/              # Authentication module
├── users/             # User management
├── care-teams/        # Care team management
├── conversations/     # Conversation management
├── messages/          # Message handling
├── websocket/         # WebSocket gateway
├── audit-log/         # Audit logging
├── redis/             # Redis service
└── common/            # Shared utilities
    ├── guards/        # RBAC guards
    ├── decorators/    # Custom decorators
    ├── filters/       # Exception filters
    └── interceptors/  # Audit interceptors
```

## 🔄 Message Lifecycle

1. **Create** - Message created via REST API
2. **Persist** - Saved to MongoDB
3. **Broadcast** - Sent via WebSocket to participants
4. **Deliver** - Client acknowledges delivery
5. **Read** - Recipient marks as read
6. **Status Update** - Sender notified of status

## 🚨 Error Handling

- Global exception filter for consistent error responses
- HIPAA-compliant error messages (no sensitive data leakage)
- Structured error logging

## 📖 Additional Documentation

- [NestJS Documentation](https://docs.nestjs.com)
- [MongoDB Transactions](https://docs.mongodb.com/manual/core/transactions/)
- [Socket.IO Documentation](https://socket.io/docs/)

## 🤝 Contributing

1. Follow TypeScript and NestJS best practices
2. Write tests for new features
3. Update documentation
4. Ensure HIPAA compliance considerations

## 📄 License

Proprietary - Healthcare System

---

**Built with ❤️ for healthcare professionals**

