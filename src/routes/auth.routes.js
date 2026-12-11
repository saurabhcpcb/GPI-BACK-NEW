const { Router } = require('express');
const {
  AuthController,
} = require('../modules/auth/controllers/auth.controller');
const { handler } = require('../common/http/handler');
const { validateInput } = require('../common/middleware/validate.middleware');
const { authenticate } = require('../common/middleware/auth.middleware');
const {
  loginRateLimit,
} = require('../common/middleware/login-rate-limit.middleware');
const { LoginDto } = require('../modules/auth/dto/login.dto');
const {
  VerifyOtpDto,
  ResendOtpDto,
} = require('../modules/auth/dto/verify-otp.dto');
const { RefreshTokenDto } = require('../modules/auth/dto/refresh-token.dto');
function createAuthRouter(services) {
  const router = Router();
  const controller = new AuthController(services.auth, services.logger);
  const authenticated = authenticate(
    services.db,
    services.redis,
    services.tokens,
    services.config,
  );
  router.post(
    '/login',
    loginRateLimit(services.redis, 'login'),
    validateInput(LoginDto, 'body', 'Invalid login details'),
    handler(200, (req, res) => controller.login(res.locals.body)),
  );
  router.post(
    '/verify-otp',
    loginRateLimit(services.redis, 'verifyOtp'),
    validateInput(VerifyOtpDto, 'body', 'Invalid OTP details'),
    handler(200, (req, res) => controller.verifyOtp(res.locals.body)),
  );
  router.post(
    '/resend-otp',
    loginRateLimit(services.redis, 'resendOtp'),
    validateInput(ResendOtpDto, 'body', 'Invalid resend OTP request'),
    handler(200, (req, res) => controller.resendOtp(res.locals.body)),
  );
  router.post(
    '/refresh',
    validateInput(RefreshTokenDto, 'body', 'Invalid refresh token request'),
    handler(200, (req, res) => controller.refreshTokens(res.locals.body)),
  );
  router.post(
    '/logout',
    authenticated,
    validateInput(RefreshTokenDto, 'body', 'Invalid logout request'),
    handler(200, (req, res) => controller.logout(req, res.locals.body)),
  );
  router.get(
    '/profile',
    authenticated,
    handler(200, (req, res) => controller.getProfile(req)),
  );
  return router;
}
module.exports = { createAuthRouter };
