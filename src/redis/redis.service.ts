import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

/**
 * Redis service for caching and pub/sub
 * Used for:
 * - Caching frequently accessed data
 * - Pub/Sub for real-time message distribution
 * - WebSocket connection management
 */
@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: RedisClientType;
  private publisher: RedisClientType;
  private subscriber: RedisClientType;

  async onModuleInit() {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

    // Main client for caching
    this.client = createClient({ url: redisUrl });
    await this.client.connect();

    // Publisher for pub/sub
    this.publisher = createClient({ url: redisUrl });
    await this.publisher.connect();

    // Subscriber for pub/sub
    this.subscriber = createClient({ url: redisUrl });
    await this.subscriber.connect();

    console.log('Redis connected');
  }

  async onModuleDestroy() {
    await this.client.quit();
    await this.publisher.quit();
    await this.subscriber.quit();
  }

  // Cache operations
  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.client.setEx(key, ttl, value);
    } else {
      await this.client.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  // Pub/Sub operations
  async publish(channel: string, message: string): Promise<void> {
    await this.publisher.publish(channel, message);
  }

  async subscribe(
    channel: string,
    callback: (message: string) => void,
  ): Promise<void> {
    await this.subscriber.subscribe(channel, callback);
  }

  async unsubscribe(channel: string): Promise<void> {
    await this.subscriber.unsubscribe(channel);
  }

  // WebSocket connection tracking
  async addConnection(userId: string, socketId: string): Promise<void> {
    await this.client.sAdd(`user:${userId}:sockets`, socketId);
  }

  async removeConnection(userId: string, socketId: string): Promise<void> {
    await this.client.sRem(`user:${userId}:sockets`, socketId);
  }

  async getUserConnections(userId: string): Promise<string[]> {
    return this.client.sMembers(`user:${userId}:sockets`);
  }
}

