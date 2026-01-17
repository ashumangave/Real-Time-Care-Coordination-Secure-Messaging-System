# System Architecture

## Overview

This document describes the architecture of the Real-Time Care Coordination & Secure Messaging System, focusing on design decisions, scalability, and HIPAA compliance considerations.

## Architecture Principles

1. **Separation of Concerns** - Clear boundaries between modules
2. **Event-Driven** - Asynchronous message processing
3. **Scalability** - Horizontal scaling support
4. **Security First** - HIPAA-aligned security practices
5. **Idempotency** - Safe retries and duplicate prevention
6. **Auditability** - Complete audit trail

## Component Architecture

### Application Layer

```
┌─────────────────────────────────────────┐
│         NestJS Application              │
│                                         │
│  ┌──────────────┐  ┌──────────────┐    │
│  │ REST API     │  │ WebSocket    │    │
│  │ Controllers  │  │ Gateway      │    │
│  └──────┬───────┘  └──────┬───────┘    │
│         │                 │             │
│  ┌──────▼─────────────────▼───────┐    │
│  │      Services Layer            │    │
│  │  - Business Logic              │    │
│  │  - Message Delivery            │    │
│  │  - Access Control              │    │
│  └──────┬─────────────────────────┘    │
│         │                               │
│  ┌──────▼──────────────────────────┐   │
│  │   Data Access Layer             │   │
│  │   - MongoDB Repositories        │   │
│  │   - Redis Cache                 │   │
│  └─────────────────────────────────┘   │
└─────────────────────────────────────────┘
```

### Module Structure

- **Auth Module** - JWT authentication, user registration
- **Users Module** - User management and profiles
- **Care Teams Module** - Care team creation and management
- **Conversations Module** - Conversation lifecycle
- **Messages Module** - Message persistence and delivery
- **WebSocket Module** - Real-time messaging gateway
- **Audit Log Module** - HIPAA-compliant audit logging
- **Redis Module** - Caching and pub/sub

## Data Flow

### Message Sending Flow

```
1. Client → REST API (POST /messages)
   ↓
2. MessagesService.create()
   ├─ Verify conversation access
   ├─ Check idempotency
   ├─ Create message in MongoDB
   └─ Update conversation lastMessage
   ↓
3. WebSocketGateway.broadcastMessage()
   ├─ Emit to conversation room (local)
   └─ Publish to Redis (cross-instance)
   ↓
4. Redis Pub/Sub
   └─ Other instances receive and broadcast
   ↓
5. Recipients receive via WebSocket
   ↓
6. Client acknowledges (message_delivered)
   ↓
7. Status updated in MongoDB
```

### Message Read Flow

```
1. Client → WebSocket (message_read event)
   ↓
2. WebSocketGateway.handleMessageRead()
   ↓
3. MessagesService.markAsRead()
   ├─ Update delivery status
   └─ Update message status
   ↓
4. Notify sender via Redis pub/sub
```

## Database Design

### MongoDB Collections

#### Users Collection
- **Purpose**: User accounts and authentication
- **Indexes**: email (unique), role, patientId
- **Sharding Key**: email (if sharding needed)

#### Conversations Collection
- **Purpose**: Conversation metadata
- **Indexes**: participants, type, careTeamId, lastMessageAt
- **Sharding Key**: participants (compound)

#### Messages Collection
- **Purpose**: Message content and delivery tracking
- **Indexes**: conversationId+createdAt, senderId, status
- **Sharding Key**: conversationId

#### Care Teams Collection
- **Purpose**: Care team definitions
- **Indexes**: patientId, members.userId
- **Sharding Key**: patientId

#### Audit Logs Collection
- **Purpose**: Immutable audit trail
- **Indexes**: userId+timestamp, resourceType+resourceId
- **TTL Index**: Optional (based on retention policy)

### Data Relationships

```
User
  ├─→ CareTeam (as patient or member)
  ├─→ Conversation (as participant)
  └─→ Message (as sender)

Conversation
  ├─→ Message (1:N)
  └─→ CareTeam (optional)

CareTeam
  └─→ Conversation (1:N)

Message
  ├─→ Conversation (N:1)
  ├─→ User (sender, N:1)
  └─→ Message (replyTo, self-reference)
```

## Scalability Strategy

### Horizontal Scaling

1. **Stateless Application**
   - No server-side sessions
   - JWT tokens for authentication
   - Shared Redis for state

2. **Load Balancing**
   ```
   Load Balancer
        │
   ┌────┴────┬─────────┬─────────┐
   │         │         │         │
   App 1   App 2    App 3    App N
   ```

3. **Database Scaling**
   - MongoDB Replica Set (read scaling)
   - MongoDB Sharding (write scaling)
   - Read preferences for queries

4. **Message Distribution**
   - Redis pub/sub for cross-instance
   - SQS for reliable queuing (production)
   - WebSocket adapter for Socket.IO clustering

### Caching Strategy

- **User Data**: Redis cache (TTL: 1 hour)
- **Conversation Metadata**: Redis cache (TTL: 30 min)
- **Care Team Data**: Redis cache (TTL: 1 hour)
- **WebSocket Connections**: Redis sets

### Performance Optimizations

1. **Database Indexes** - All query patterns indexed
2. **Pagination** - Cursor-based for messages
3. **Connection Pooling** - MongoDB and Redis
4. **Lazy Loading** - Populate only when needed
5. **Batch Operations** - Bulk updates where possible

## Security Architecture

### Authentication Flow

```
1. User Login
   ↓
2. Validate Credentials (bcrypt)
   ↓
3. Generate JWT Token
   ├─ Payload: userId, email, role
   └─ Expiry: 24 hours
   ↓
4. Client stores token
   ↓
5. Token sent with each request
   ↓
6. JWT Strategy validates token
   ↓
7. User attached to request
```

### Authorization Flow

```
1. Request arrives with JWT
   ↓
2. JwtAuthGuard validates token
   ↓
3. RolesGuard checks required roles
   ↓
4. Service layer enforces resource-level permissions
   ↓
5. Access granted/denied
```

### WebSocket Authentication

```
1. Client connects with token in handshake
   ↓
2. Gateway validates JWT
   ↓
3. User stored in socket.data
   ↓
4. User joins personal room (user:userId)
   ↓
5. All events authenticated via socket.data.user
```

## Event-Driven Architecture

### Events

1. **Message Created** - Triggered when message saved
2. **Message Delivered** - Recipient acknowledges delivery
3. **Message Read** - Recipient marks as read
4. **User Connected** - WebSocket connection established
5. **User Disconnected** - WebSocket disconnection

### Event Handlers

- **WebSocket Gateway** - Real-time event distribution
- **Redis Pub/Sub** - Cross-instance event propagation
- **Audit Logger** - Event logging for compliance

## HIPAA Compliance Considerations

### Technical Safeguards

1. **Access Control**
   - Role-based permissions
   - Resource-level authorization
   - Audit logging

2. **Encryption**
   - TLS/SSL for data in transit
   - MongoDB encryption at rest
   - S3 encryption for attachments

3. **Audit Controls**
   - Complete audit trail
   - Immutable logs
   - Regular log reviews

4. **Integrity Controls**
   - Message immutability
   - Soft deletion (retention)
   - Version control

### Administrative Safeguards

- User access management
- Security incident procedures
- Workforce training
- Business Associate Agreements (BAAs)

### Physical Safeguards

- AWS data center security
- Access controls
- Workstation security

## Deployment Architecture (AWS)

### Production Setup

```
Internet
   │
   ▼
AWS API Gateway / ALB
   │
   ▼
ECS Fargate (NestJS Containers)
   │
   ├─→ MongoDB Atlas (Replica Set)
   ├─→ ElastiCache (Redis)
   ├─→ S3 (Attachments)
   ├─→ SQS (Message Queue)
   ├─→ SNS (Alerts)
   └─→ CloudWatch (Logging)
```

### High Availability

- Multi-AZ deployment
- Auto-scaling groups
- Health checks
- Database replication
- Redis cluster mode

## Monitoring & Observability

### Metrics

- API response times
- WebSocket connection count
- Message delivery latency
- Database query performance
- Error rates

### Logging

- Application logs (CloudWatch)
- Audit logs (MongoDB)
- Access logs (ALB)
- Error tracking (Sentry)

### Alerts

- High error rates
- Database connection issues
- Redis unavailability
- High latency
- Security events

## Disaster Recovery

1. **Backup Strategy**
   - MongoDB daily backups
   - S3 versioning
   - Configuration backups

2. **Recovery Procedures**
   - Point-in-time recovery
   - Multi-region replication
   - Failover procedures

3. **Testing**
   - Regular DR drills
   - Backup restoration tests

## Future Enhancements

1. **Message Encryption** - End-to-end encryption
2. **File Attachments** - S3 integration
3. **Push Notifications** - Mobile app support
4. **Message Search** - Full-text search (Elasticsearch)
5. **Analytics** - Message analytics dashboard
6. **Integration** - EHR system integration
7. **AI Features** - Message summarization, alerts

