const { randomUUID } = require('node:crypto');
const { HttpException, ServiceUnavailableException } = require('../errors');

function loginRateLimit(redis, route) {
  return async (req, res, next) => {
    try {
      const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
      let retryAfter;
      try {
        retryAfter = await redis.consumeRateLimit(
          `rate-limit:auth:${route}:${ip}`,
          randomUUID(),
          route === 'resendOtp' ? 5 : 10,
          60000,
        );
      } catch {
        throw new ServiceUnavailableException(
          'Login is temporarily unavailable',
        );
      }
      if (retryAfter > 0) {
        res.setHeader('Retry-After', Math.ceil(retryAfter / 1000));
        throw new HttpException(
          'Too many login requests. Try again later.',
          429,
        );
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { loginRateLimit };
