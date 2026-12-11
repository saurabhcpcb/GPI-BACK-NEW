class CaptchaController {
  captchaService;
  logger;
  constructor(captchaService, logger) {
    this.captchaService = captchaService;
    this.logger = logger;
  }
  async getCaptcha() {
    const result = await this.captchaService.generateCaptcha();
    return {
      statusCode: 200,
      message: 'Captcha generated successfully',
      data: result,
    };
  }
}

module.exports = { CaptchaController };
