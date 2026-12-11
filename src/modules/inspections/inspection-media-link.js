const { createCipheriv, createDecipheriv, randomBytes } = require('node:crypto');
const { ServiceUnavailableException } = require('../../common/errors');

const MEDIA_LINK_TTL_SECONDS = 300;

function tokenKey() {
  const key = process.env.INSPECTION_MEDIA_TOKEN_KEY?.trim();
  if (!/^[\da-f]{64}$/i.test(key ?? ''))
    throw new ServiceUnavailableException(
      'Inspection media links are unavailable; configure INSPECTION_MEDIA_TOKEN_KEY as 64 hexadecimal characters',
    );
  return Buffer.from(key, 'hex');
}

function encryptPathPayload(payload, key) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, nonce);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString(
    'base64url',
  );
}

function decryptPathPayload(token, expectedKind, key) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]+$/.test(token))
    return null;
  try {
    const sealed = Buffer.from(token, 'base64url');
    if (sealed.length <= 28) return null;
    const nonce = sealed.subarray(0, 12);
    const authTag = sealed.subarray(12, 28);
    const ciphertext = sealed.subarray(28);
    const decipher = createDecipheriv('aes-256-gcm', key, nonce);
    decipher.setAuthTag(authTag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]);
    const payload = JSON.parse(plaintext.toString('utf8'));
    if (
      payload.purpose !== 'inspection-media' ||
      payload.kind !== expectedKind ||
      !Number.isSafeInteger(payload.inspection_id) ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    )
      return null;
    return payload;
  } catch {
    return null;
  }
}

function createEncryptedInspectionMediaPath(inspectionId, unitCode, photoId) {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + MEDIA_LINK_TTL_SECONDS;
  const key = tokenKey();
  return {
    encryptedUnitCode: encryptPathPayload(
      {
        purpose: 'inspection-media',
        kind: 'unit',
        inspection_id: Number(inspectionId),
        unit_code: unitCode,
        exp,
      },
      key,
    ),
    encryptedPhotoId: encryptPathPayload(
      {
        purpose: 'inspection-media',
        kind: 'photo',
        inspection_id: Number(inspectionId),
        photo_id: Number(photoId),
        exp,
      },
      key,
    ),
    expiresAt: new Date(exp * 1000),
  };
}

function decryptInspectionMediaPath(encryptedUnitCode, encryptedPhotoId) {
  let key;
  try {
    key = tokenKey();
  } catch {
    return null;
  }
  const unit = decryptPathPayload(encryptedUnitCode, 'unit', key);
  const photo = decryptPathPayload(encryptedPhotoId, 'photo', key);
  if (
    !unit ||
    !photo ||
    unit.inspection_id <= 0 ||
    photo.photo_id <= 0 ||
    unit.inspection_id !== photo.inspection_id ||
    unit.exp !== photo.exp ||
    typeof unit.unit_code !== 'string' ||
    !unit.unit_code.length ||
    !Number.isSafeInteger(photo.photo_id)
  )
    return null;
  return {
    inspectionId: unit.inspection_id,
    unitCode: unit.unit_code,
    photoId: photo.photo_id,
  };
}

module.exports = {
  createEncryptedInspectionMediaPath,
  decryptInspectionMediaPath,
};
