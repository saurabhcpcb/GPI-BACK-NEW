const { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto');
const { ServiceUnavailableException } = require('../../common/errors');

function tokenKey() {
  const value = process.env.PROFILE_PICTURE_TOKEN_KEY?.trim();
  if (!/^[\da-f]{64}$/i.test(value ?? ''))
    throw new ServiceUnavailableException(
      'Public profile picture URLs are unavailable; configure PROFILE_PICTURE_TOKEN_KEY as 64 hexadecimal characters',
    );
  return Buffer.from(value, 'hex');
}

function createPublicProfilePictureToken(userId) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', tokenKey(), nonce);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify({ purpose: 'profile-picture', user_id: userId }), 'utf8'),
    cipher.final(),
  ]);
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString('base64url');
}

function readPublicProfilePictureUserId(token) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const sealed = Buffer.from(token, 'base64url');
    if (sealed.length <= 28) return null;
    const decipher = createDecipheriv('aes-256-gcm', tokenKey(), sealed.subarray(0, 12));
    decipher.setAuthTag(sealed.subarray(12, 28));
    const plaintext = Buffer.concat([
      decipher.update(sealed.subarray(28)),
      decipher.final(),
    ]);
    const payload = JSON.parse(plaintext.toString('utf8'));
    return payload.purpose === 'profile-picture' &&
      Number.isSafeInteger(payload.user_id) && payload.user_id > 0
      ? payload.user_id
      : null;
  } catch {
    return null;
  }
}

function publicProfilePictureUrl(userId) {
  return `/api/users/profile-picture/${createPublicProfilePictureToken(userId)}`;
}

module.exports = { publicProfilePictureUrl, readPublicProfilePictureUserId };
