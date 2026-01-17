import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CareTeamsModule } from './care-teams/care-teams.module';
import { ConversationsModule } from './conversations/conversations.module';
import { MessagesModule } from './messages/messages.module';
import { WebSocketModule } from './websocket/websocket.module';
import { AuditLogModule } from './audit-log/audit-log.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    // Configuration module - loads environment variables
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    // MongoDB connection
    MongooseModule.forRoot(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/care-coordination',
      {
        // Enable transactions for replica sets
        // Note: Transactions require MongoDB replica set in production
      },
    ),
    // Schedule module for background tasks
    ScheduleModule.forRoot(),
    // Redis module for caching and pub/sub
    RedisModule,
    // Feature modules
    AuthModule,
    UsersModule,
    CareTeamsModule,
    ConversationsModule,
    MessagesModule,
    WebSocketModule,
    AuditLogModule,
  ],
})
export class AppModule {}
