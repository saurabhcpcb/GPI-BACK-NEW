class AuthController {
  authService;
  logger;
  constructor(authService, logger) {
    this.authService = authService;
    this.logger = logger;
  }
  async login(loginDto) {
    const result = await this.authService.login(loginDto);
    return {
      statusCode: 200,
      message: 'OTP sent to your registered mobile number',
      data: result,
    };
  }
  async verifyOtp(verifyOtpDto) {
    const result = await this.authService.verifyOtp(verifyOtpDto);
    return {
      statusCode: 200,
      message: 'Login successful',
      data: result,
    };
  }
  async resendOtp(resendOtpDto) {
    const result = await this.authService.resendOtp(resendOtpDto.email);
    return {
      statusCode: 200,
      message: 'OTP resent to your registered mobile number',
      data: result,
    };
  }
  async refreshTokens(refreshTokenDto) {
    const result = await this.authService.refreshTokens(
      refreshTokenDto.refreshToken,
    );
    return {
      statusCode: 200,
      message: 'Tokens refreshed successfully',
      data: result,
    };
  }
  async logout(req, body) {
    const accessToken = (req.headers.authorization ?? '').replace(
      /^Bearer\s+/i,
      '',
    );
    const result = await this.authService.logout(
      req.user.id,
      accessToken,
      body.refreshToken,
    );
    return {
      statusCode: 200,
      message: result.message,
    };
  }
  getProfile(req) {
    return {
      statusCode: 200,
      message: 'Profile retrieved successfully',
      data: req.user,
    };
  }
}

module.exports = { AuthController };
