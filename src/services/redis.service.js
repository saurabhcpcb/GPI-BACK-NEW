const Redis = require('ioredis');

class RedisService {
  configService;
  logger;
  redisClient;
  constructor(configService, logger) {
    this.configService = configService;
    this.logger = logger;
  }
  initialize() {
    const host = this.configService.get('REDIS_HOST', 'localhost');
    const port = this.configService.get('REDIS_PORT', 6379);
    const password = this.configService.get('REDIS_PASSWORD', '');
    this.redisClient = new Redis({
      host,
      port: Number(port),
      password: password || undefined,
      lazyConnect: true,
      retryStrategy: (times) => {
        if (times > 3) {
          this.logger.warn(
            'Max Redis reconnect attempts reached.',
            'RedisService',
          );
          return null;
        }
        return Math.min(times * 100, 2000);
      },
    });
    this.redisClient.on('error', (err) => {
      this.logger.error(
        'Redis Error: ' + err.message,
        err.stack,
        'RedisService',
      );
    });
    this.redisClient
      .connect()
      .then(() => {
        this.logger.log(
          `Redis connected successfully on ${host}:${port}`,
          'RedisService',
        );
      })
      .catch((err) => {
        this.logger.warn(
          `Redis connection warning (${err.message}). Ensure Redis is running on ${host}:${port}`,
          'RedisService',
        );
      });
  }
  async set(key, value, ttlSeconds) {
    try {
      if (ttlSeconds) {
        await this.redisClient.set(key, value, 'EX', ttlSeconds);
      } else {
        await this.redisClient.set(key, value);
      }
    } catch (err) {
      this.logger.error(
        `Error setting key ${key} in Redis: ${err.message}`,
        err.stack,
        'RedisService',
      );
      throw err;
    }
  }
  async get(key) {
    try {
      const val = await this.redisClient.get(key);
      return val;
    } catch (err) {
      this.logger.error(
        `Error getting key ${key} from Redis: ${err.message}`,
        err.stack,
        'RedisService',
      );
      return null;
    }
  }
  async del(key) {
    try {
      const res = await this.redisClient.del(key);
      return res;
    } catch (err) {
      this.logger.error(
        `Error deleting key ${key} from Redis: ${err.message}`,
        err.stack,
        'RedisService',
      );
      return 0;
    }
  }
  async consumeRateLimit(key, requestId, limit, windowMs) {
    // Check and record the request atomically using Redis's clock.
    const retryAfterMs = await this.redisClient.eval(
      `
      local time = redis.call('TIME')
      local now = tonumber(time[1]) * 1000 + math.floor(tonumber(time[2]) / 1000)
      local window = tonumber(ARGV[2])
      redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window)
      if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[1]) then
        local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
        return tonumber(oldest[2]) + window - now
      end
      redis.call('ZADD', KEYS[1], now, ARGV[3])
      redis.call('PEXPIRE', KEYS[1], window)
      return 0
      `,
      1,
      key,
      limit,
      windowMs,
      requestId,
    );
    return Number(retryAfterMs);
  }
  close() {
    if (this.redisClient) {
      this.redisClient.disconnect();
      this.logger.log('Redis disconnected', 'RedisService');
    }
  }
}

module.exports = { RedisService };
