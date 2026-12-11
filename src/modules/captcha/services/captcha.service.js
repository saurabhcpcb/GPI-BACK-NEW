const { BadRequestException } = require('../../../common/errors');
const svgCaptcha = require('svg-captcha');
const { randomUUID } = require('crypto');

class CaptchaService {
  redisService;
  configService;
  logger;
  captchaTtl;
  constructor(redisService, configService, logger) {
    this.redisService = redisService;
    this.configService = configService;
    this.logger = logger;
    this.captchaTtl = Number(this.configService.get('CAPTCHA_TTL', 300));
  }
  async generateCaptcha() {
    const captcha = svgCaptcha.create({
      size: 6,
      ignoreChars: '0o1iIl',
      noise: 2,
      color: true,
      background: '#e2e2e2',
      width: 180,
      height: 75,
      fontSize: 68,
    });
    const captchaId = randomUUID();
    const redisKey = `captcha:${captchaId}`;
    // Store the exact text with original casing
    await this.redisService.set(redisKey, captcha.text, this.captchaTtl);
    const base64Captcha = `data:image/svg+xml;base64,${Buffer.from(captcha.data).toString('base64')}`;
    return {
      captchaId,
      captcha: captcha.text,
      data: base64Captcha,
    };
  }
  async verifyCaptcha(captchaId, inputCode) {
    if (!captchaId || !inputCode) {
      this.logger.warn(
        'Captcha verification failed: Missing captcha ID or code',
        'CaptchaService',
      );
      throw new BadRequestException('Captcha ID and Code are required');
    }
    const redisKey = `captcha:${captchaId}`;
    const storedCode = await this.redisService.get(redisKey);
    if (!storedCode) {
      this.logger.warn(
        `Captcha verification failed: Expired or invalid ID [ID: ${captchaId}]`,
        'CaptchaService',
      );
      throw new BadRequestException('Captcha expired or invalid captcha');
    }
    // Immediately delete the key to prevent reuse
    await this.redisService.del(redisKey);
    // Strict case-sensitive comparison
    if (storedCode !== inputCode) {
      this.logger.warn(
        `Captcha verification failed: Code mismatch for [ID: ${captchaId}]`,
        'CaptchaService',
      );
      throw new BadRequestException('Invalid captcha code');
    }
    return true;
  }
}

module.exports = { CaptchaService };
