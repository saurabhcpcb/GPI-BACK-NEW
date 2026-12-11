class ConfigService {
  values;
  constructor(values = process.env) {
    this.values = values;
  }
  get(key, defaultValue) {
    return this.values[key] ?? defaultValue;
  }
  validateStartup() {
    for (const key of ['DATABASE_URL', 'JWT_SECRET', 'JWT_REFRESH_SECRET']) {
      if (!this.values[key]?.trim()) throw new Error(`${key} is required`);
    }
    const port = Number(this.get('PORT', '3000'));
    if (!Number.isInteger(port) || port < 1 || port > 65535)
      throw new Error('PORT must be between 1 and 65535');
    const mode = this.get('AUTH_OTP_MODE', 'production');
    if (!['development', 'production'].includes(mode))
      throw new Error('AUTH_OTP_MODE must be development or production');
    if (this.get('NODE_ENV') === 'production' && mode === 'development')
      throw new Error(
        'Development OTP mode cannot be used with NODE_ENV=production',
      );
  }
}

module.exports = { ConfigService };
