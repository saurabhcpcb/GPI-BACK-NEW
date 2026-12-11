const {
  BadRequestException,
  InternalServerErrorException,
} = require('../common/errors');
const nodemailer = require('nodemailer');

class EmailService {
  configService;
  logger;
  transporter;
  constructor(configService, logger) {
    this.configService = configService;
    this.logger = logger;
    const host = this.configService.get('EMAIL_HOST', 'smtp.gmail.com');
    const port = Number(this.configService.get('EMAIL_PORT', 587));
    const user = this.configService.get('EMAIL_USER', '');
    const pass = this.configService.get('EMAIL_PASS', '');
    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });
  }
  async sendMail(to, subject, html, text) {
    if (!to || !subject || !html) {
      throw new BadRequestException(
        'Recipient email (to), subject, and body (html) are required',
      );
    }
    const from = this.configService.get('EMAIL_USER');
    try {
      const info = await this.transporter.sendMail({
        from: `"GPI Portal - CPCB" <${from}>`,
        to,
        subject,
        text: text || html.replace(/<[^>]+>/g, ''),
        html,
      });
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send email to ${to}: ${error.message}`,
        error.stack,
        'EmailService',
      );
      throw new InternalServerErrorException(
        `Failed to send email: ${error.message}`,
      );
    }
  }
}

module.exports = { EmailService };
