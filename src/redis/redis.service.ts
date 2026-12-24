import { Redis } from 'ioredis';
import {
  Injectable,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from '@Common';

@Injectable()
export class RedisService implements OnModuleInit, OnApplicationShutdown {
  private client?: Redis;
  private readonly attempts = new Map<string, number>();

  constructor(
    private readonly configService: ConfigService<EnvironmentVariables, true>,
  ) {}

  async onModuleInit() {
    if (this.configService.get('NODE_ENV') === 'development') return;
    this.client = new Redis(this.configService.get('REDIS_URI'), {
      lazyConnect: true,
    });

    this.client.on('error', (err: Error) => {
      throw err;
    });

    await this.client.connect();
  }

  async incrementAuthAttempts(key: string): Promise<number> {
    if (this.configService.get('NODE_ENV') === 'development') {
      const count = (this.attempts.get(key) ?? 0) + 1;
      if (count === 1)
        setTimeout(() => this.attempts.delete(key), 60000).unref();
      this.attempts.set(key, count);
      return count;
    }
    if (!this.client) throw new Error('Redis is not initialized');
    return Number(
      await this.client.eval(
        "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],60) end; return n",
        1,
        key,
      ),
    );
  }
  async onApplicationShutdown() {
    if (this.client) {
      await this.client.quit();
    }
  }
}
