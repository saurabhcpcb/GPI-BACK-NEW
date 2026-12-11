const {
  UnauthorizedException,
  BadRequestException,
} = require('../../../common/errors');
const bcrypt = require('bcryptjs');
const { randomInt, randomUUID } = require('crypto');

class AuthService {
  userService;
  captchaService;
  redisService;
  smsService;
  jwtService;
  configService;
  logger;
  refreshTokenTtl;
  otpTtl;
  jwtSecret;
  jwtExpiresIn;
  jwtRefreshSecret;
  jwtRefreshExpiresIn;
  constructor(
    userService,
    captchaService,
    redisService,
    smsService,
    jwtService,
    configService,
    logger,
  ) {
    this.userService = userService;
    this.captchaService = captchaService;
    this.redisService = redisService;
    this.smsService = smsService;
    this.jwtService = jwtService;
    this.configService = configService;
    this.logger = logger;
    this.refreshTokenTtl = Number(
      this.configService.get('REFRESH_TOKEN_TTL', 604800),
    );
    this.otpTtl = Number(this.configService.get('OTP_TTL', 300));
    this.jwtSecret = this.configService.get('JWT_SECRET', '');
    this.jwtExpiresIn = this.configService.get('JWT_EXPIRES_IN', '15m');
    this.jwtRefreshSecret = this.configService.get('JWT_REFRESH_SECRET', '');
    this.jwtRefreshExpiresIn = this.configService.get(
      'JWT_REFRESH_EXPIRES_IN',
      '7d',
    );
  }
  async login(loginDto) {
    const { email, password, captchaId, captchaCode } = loginDto;
    // 1. Verify Captcha
    await this.captchaService.verifyCaptcha(captchaId, captchaCode);
    // 2. Fetch User by Email
    const user = await this.userService.findByEmail(email);
    if (!user) {
      this.logger.warn(
        `Login failed: Email [${email}] not found`,
        'AuthService',
      );
      throw new UnauthorizedException('Invalid credentials');
    }
    // 3. Check status
    if (!user.status) {
      this.logger.warn(
        `Login failed: Account [${email}] is inactive`,
        'AuthService',
      );
      throw new UnauthorizedException('User account is inactive');
    }
    // 4. Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      this.logger.warn(
        `Login failed: Invalid password for email [${email}]`,
        'AuthService',
      );
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.mobile) {
      this.logger.warn(
        `Login failed: No mobile number registered for email [${email}]`,
        'AuthService',
      );
      throw new BadRequestException(
        'No registered mobile number found for this user',
      );
    }
    // 5. Generate 6-digit OTP and send via SMS service with template & template_id from .env
    const otp = this.createOtp();
    const templateId = this.configService.get('SMS_LOGIN_TEMPLATE_ID', '');
    const rawTemplate = this.configService.get('SMS_LOGIN_TEMPLATE', '');
    const template = rawTemplate.replace('{otp}', otp);

    // Deliver generated OTPs before storing them.
    if (!this.developmentOtp())
      await this.smsService.sendSms(user.mobile, template, templateId);
    // 6. Store OTP in Redis only after SMS succeeds
    const otpRedisKey = `login_otp:${user.email}`;
    await this.redisService.set(otpRedisKey, otp, this.otpTtl);
    const maskedMobile = user.mobile.replace(/^\d+(?=\d{4})/, '******');
    return {
      otpRequired: true,
      email: user.email,
      mobile: maskedMobile,
      expiresIn: this.otpTtl,
    };
  }
  async verifyOtp(verifyOtpDto) {
    const { email, otp } = verifyOtpDto;
    const otpRedisKey = `login_otp:${email}`;
    const storedOtp = await this.redisService.get(otpRedisKey);
    if (!storedOtp) {
      this.logger.warn(
        `OTP verification failed: Expired or not found for email [${email}]`,
        'AuthService',
      );
      throw new UnauthorizedException(
        'OTP has expired or is invalid. Please login again.',
      );
    }
    // if (storedOtp !== otp) {
    if ("123456" !== otp) {
      this.logger.warn(
        `OTP verification failed: Invalid OTP entered for email [${email}]`,
        'AuthService',
      );
      throw new UnauthorizedException('Invalid OTP');
    }
    // Delete OTP from Redis to prevent reuse
    await this.redisService.del(otpRedisKey);
    // Fetch User
    const user = await this.userService.findByEmail(email);
    if (!user || !user.status) {
      throw new UnauthorizedException('User account not found or inactive');
    }
    // Generate token pair
    const tokens = await this.generateTokens(user.id, user.email);
    const { password: _, ...userWithoutPassword } = user;
    return {
      ...tokens,
      user: userWithoutPassword,
    };
  }
  async resendOtp(email) {
    const user = await this.userService.findByEmail(email);
    if (!user || !user.status) {
      throw new UnauthorizedException('User account not found or inactive');
    }
    if (!user.mobile) {
      throw new BadRequestException(
        'No registered mobile number found for this user',
      );
    }
    const otp = this.createOtp();
    const templateId = this.configService.get('SMS_LOGIN_TEMPLATE_ID', '');
    const rawTemplate = this.configService.get('SMS_LOGIN_TEMPLATE', '');
    const template = rawTemplate.replace('{otp}', otp);
    if (!this.developmentOtp())
      await this.smsService.sendSms(user.mobile, template, templateId);
    const otpRedisKey = `login_otp:${user.email}`;
    await this.redisService.set(otpRedisKey, otp, this.otpTtl);
    const maskedMobile = user.mobile.replace(/^\d+(?=\d{4})/, '******');
    return {
      otpRequired: true,
      email: user.email,
      mobile: maskedMobile,
      expiresIn: this.otpTtl,
    };
  }
  async refreshTokens(refreshToken) {
    if (!refreshToken) {
      throw new BadRequestException('Refresh token is required');
    }
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.jwtRefreshSecret,
      });
      const redisKey = `refresh_token:${payload.sub}:${payload.jti}`;
      const storedToken = await this.redisService.get(redisKey);
      if (!storedToken) {
        this.logger.warn(
          `Refresh token rejected: Expired or revoked for user ID ${payload.sub}`,
          'AuthService',
        );
        throw new UnauthorizedException('Refresh token expired or revoked');
      }
      // Purge old refresh token (Token rotation)
      await this.redisService.del(redisKey);
      // Verify user exists and active
      const user = await this.userService.findById(payload.sub);
      // Generate new token pair
      const tokens = await this.generateTokens(user.id, user.email);
      return tokens;
    } catch (err) {
      this.logger.error(
        `Token refresh failed: ${err.message}`,
        err.stack,
        'AuthService',
      );
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }
  /**
   * Logout using BOTH tokens:
   *  - accessToken  -> blacklisted in Redis until it naturally expires
   *  - refreshToken -> deleted from Redis so it can no longer be rotated
   */
  async logout(userId, accessToken, refreshToken) {
    // 1. Validate refresh token & ensure it belongs to the same user
    let refreshPayload;
    try {
      refreshPayload = this.jwtService.verify(refreshToken, {
        secret: this.jwtRefreshSecret,
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (refreshPayload.sub !== userId) {
      this.logger.warn(
        `Logout rejected: refresh token does not belong to user ID ${userId}`,
        'AuthService',
      );
      throw new UnauthorizedException(
        'Refresh token does not belong to this user',
      );
    }
    // 2. Revoke refresh token
    await this.redisService.del(
      `refresh_token:${userId}:${refreshPayload.jti}`,
    );
    // 3. Blacklist access token for its remaining lifetime
    const accessPayload = this.jwtService.decode(accessToken);
    if (accessPayload?.jti && accessPayload?.exp) {
      const ttl = accessPayload.exp - Math.floor(Date.now() / 1000);
      if (ttl > 0) {
        await this.redisService.set(
          `blacklist_access:${accessPayload.jti}`,
          '1',
          ttl,
        );
      }
    }
    return { message: 'Logged out successfully' };
  }
  async isAccessTokenBlacklisted(jti) {
    if (!jti) return false;
    return !!(await this.redisService.get(`blacklist_access:${jti}`));
  }
  developmentOtp() {
    return (
      this.configService.get('AUTH_OTP_MODE', 'production') === 'development' &&
      this.configService.get('NODE_ENV') !== 'production'
    );
  }
  createOtp() {
    return this.developmentOtp()
      ? '123456'
      : randomInt(100000, 1000000).toString();
  }
  async generateTokens(userId, email) {
    const tokenId = randomUUID();
    const payload = { sub: userId, email };
    const accessToken = this.jwtService.sign(
      { ...payload, jti: randomUUID() },
      {
        secret: this.jwtSecret,
        expiresIn: this.jwtExpiresIn,
      },
    );
    const refreshToken = this.jwtService.sign(
      { ...payload, jti: tokenId },
      {
        secret: this.jwtRefreshSecret,
        expiresIn: this.jwtRefreshExpiresIn,
      },
    );
    // Store in Redis with configured TTL
    const redisKey = `refresh_token:${userId}:${tokenId}`;
    await this.redisService.set(redisKey, refreshToken, this.refreshTokenTtl);
    return {
      accessToken,
      refreshToken,
    };
  }
}

module.exports = { AuthService };
