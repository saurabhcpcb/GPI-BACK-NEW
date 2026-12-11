const jwt = require('jsonwebtoken');

class TokenService {
  sign(payload, options) {
    return jwt.sign(payload, options.secret, {
      algorithm: 'HS256',
      expiresIn: options.expiresIn,
    });
  }
  verify(token, options) {
    const payload = jwt.verify(token, options.secret, {
      algorithms: ['HS256'],
    });
    if (
      typeof payload === 'string' ||
      typeof payload.sub !== 'number' ||
      !Number.isInteger(payload.sub) ||
      typeof payload.email !== 'string'
    ) {
      throw new Error('Invalid token payload');
    }
    return payload;
  }
  decode(token) {
    const payload = jwt.decode(token);
    return payload && typeof payload === 'object' ? payload : null;
  }
}

module.exports = { TokenService };
