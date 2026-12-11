const {
  BadRequestException,
  InternalServerErrorException,
} = require('../common/errors');
const { createHash } = require('crypto');

class SmsService {
  configService;
  logger;
  smsUrl;
  username;
  password;
  senderId;
  secureKey;
  constructor(configService, logger) {
    this.configService = configService;
    this.logger = logger;
    this.smsUrl = this.configService.get('SMS_URL', '');
    this.username = this.configService.get('SMS_USERNAME', '');
    this.password = this.configService.get('SMS_PASSWORD', '');
    this.senderId = this.configService.get('SMS_SENDER_ID', '');
    this.secureKey = this.configService.get('SMS_SECURE_KEY', '');
  }
  /**
   * Generates SHA-1 encrypted password required by CDAC MSDG
   */
  encryptPassword(password) {
    return createHash('sha1').update(password.trim()).digest('hex');
  }
  /**
   * Generates SHA-512 hash key required by CDAC MSDG:
   * sha512(username + senderid + content + secureKey)
   */
  generateHashKey(username, senderId, message, secureKey) {
    const raw = `${username.trim()}${senderId.trim()}${message.trim()}${secureKey.trim()}`;
    return createHash('sha512').update(raw).digest('hex');
  }
  async sendSms(mobileNo, template, templateId) {
    if (!mobileNo || !template || !templateId) {
      throw new BadRequestException(
        'Mobile number, SMS template, and template_id are required',
      );
    }
    try {
      const cleanMobile = mobileNo.replace(/\D/g, '').slice(-10);
      const encryptedPassword = this.encryptPassword(this.password);
      const key = this.generateHashKey(
        this.username,
        this.senderId,
        template,
        this.secureKey,
      );
      const params = new URLSearchParams();
      params.append('username', this.username.trim());
      params.append('password', encryptedPassword);
      params.append('senderid', this.senderId.trim());
      params.append('content', template.trim());
      params.append('smsservicetype', 'singlemsg');
      params.append('mobileno', cleanMobile);
      params.append('key', key);
      params.append('templateid', templateId.trim());
      const response = await fetch(this.smsUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const responseText = (await response.text()).trim();
      this.logger.log(
        `CDAC SMS Gateway response for ${cleanMobile} [Status ${response.status}]: ${responseText}`,
        'SmsService',
      );
      // CDAC returns HTTP 200 with "402,MsgID = ..." on success, and other 4xx codes on error
      if (!response.ok || !responseText.startsWith('402')) {
        throw new InternalServerErrorException(
          `Failed to send OTP SMS. Gateway response: ${responseText || response.statusText}`,
        );
      }
      return responseText;
    } catch (error) {
      this.logger.error(
        `Failed to send SMS to ${mobileNo}: ${error.message}`,
        error.stack,
        'SmsService',
      );
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        `SMS sending failed: ${error.message}`,
      );
    }
  }
}

module.exports = { SmsService };
