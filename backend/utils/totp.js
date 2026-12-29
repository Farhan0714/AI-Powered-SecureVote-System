const crypto = require('crypto');
const QRCode = require('qrcode');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Generate a random Base32 secret string (default 16 chars = 80 bits).
 */
function generateBase32Secret(length = 16) {
  const bytes = crypto.randomBytes(length);
  let secret = '';
  for (let i = 0; i < bytes.length; i++) {
    secret += BASE32_ALPHABET[bytes[i] % BASE32_ALPHABET.length];
  }
  return secret;
}

/**
 * Decode Base32 string to Buffer.
 */
function base32Decode(base32) {
  let bits = '';
  const cleanStr = (base32 || '').toUpperCase().replace(/=/g, '').replace(/\s+/g, '');
  for (let i = 0; i < cleanStr.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleanStr[i]);
    if (idx === -1) continue;
    bits += idx.toString(2).padStart(5, '0');
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  return Buffer.from(bytes);
}

/**
 * Generate TOTP 6-digit code for a given secret and timeStep.
 */
function generateTotpToken(secret, timeStep = Math.floor(Date.now() / 1000 / 30)) {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  let tmp = BigInt(timeStep);
  for (let i = 7; i >= 0; i--) {
    buf[i] = Number(tmp & 0xffn);
    tmp = tmp >> 8n;
  }
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code = ((hmac[offset] & 0x7f) << 24 |
                (hmac[offset + 1] & 0xff) << 16 |
                (hmac[offset + 2] & 0xff) << 8 |
                (hmac[offset + 3] & 0xff)) % 1000000;
  return code.toString().padStart(6, '0');
}

/**
 * Verify a 6-digit TOTP token against secret.
 * Allows window offset (default 1 step = +/- 30s) to account for time drift.
 */
function verifyTotpToken(token, secret, window = 1) {
  if (!token || !secret) return false;
  const cleanToken = String(token).trim();
  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (let errorWindow = -window; errorWindow <= window; errorWindow++) {
    const generated = generateTotpToken(secret, currentStep + errorWindow);
    if (generated === cleanToken) return true;
  }
  return false;
}

/**
 * Generate standard otpauth:// URL for authenticator apps.
 */
function generateOtpauthUrl(secret, accountName, issuer = 'SecureVote') {
  const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(accountName)}`;
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
}

/**
 * Generate Base64 Data URL QR Code image from otpauth URL.
 */
async function generateQrCode(otpauthUrl) {
  return await QRCode.toDataURL(otpauthUrl);
}

module.exports = {
  generateBase32Secret,
  generateTotpToken,
  verifyTotpToken,
  generateOtpauthUrl,
  generateQrCode
};
