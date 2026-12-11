const { RedisService } = require('../../src/services/redis.service');

class MemoryRedis extends RedisService {
  entries = new Map();
  initialize() {}
  close() {
    this.entries.clear();
  }
  async set(key, value, ttlSeconds) {
    this.entries.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : undefined,
    });
  }
  async get(key) {
    const entry = this.entries.get(key);
    if (entry?.expiresAt && entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return null;
    }
    return entry?.value ?? null;
  }
  async del(key) {
    return this.entries.delete(key) ? 1 : 0;
  }
  async consumeRateLimit() {
    return 0;
  }
}

module.exports = { MemoryRedis };
