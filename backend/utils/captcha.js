const crypto = require('crypto');

const CAPTCHA_SECRET = process.env.JWT_SECRET || 'securevote_captcha_secret_key_2026';
const CAPTCHA_EXPIRY_MS = 10 * 60 * 1000;

const ipRateLimits = new Map();

function cleanOldRateLimits() {
  const now = Date.now();
  for (const [ip, timestamps] of ipRateLimits.entries()) {
    const valid = timestamps.filter(ts => now - ts < 15 * 60 * 1000);
    if (valid.length === 0) {
      ipRateLimits.delete(ip);
    } else {
      ipRateLimits.set(ip, valid);
    }
  }
}
setInterval(cleanOldRateLimits, 5 * 60 * 1000);

function generateCaptchaText(length = 6) {
  const chars = '346789ABCDEFGHJKLMNPQRTUVWXY';
  let text = '';
  for (let i = 0; i < length; i++) {
    text += chars[Math.floor(Math.random() * chars.length)];
  }
  return text;
}

function generateCaptchaSvg(text) {
  const width = 200;
  const height = 60;
  const bgColors = ['#f8fafc', '#f1f5f9', '#eff6ff', '#fefce8', '#f0fdf4'];
  const bgColor = bgColors[Math.floor(Math.random() * bgColors.length)];

  // 1. Generate random background gradient/pattern
  const gradId = `grad_${Math.floor(Math.random() * 10000)}`;
  const gradient = `<defs>
    <linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bgColor}" />
      <stop offset="50%" stop-color="#e2e8f0" />
      <stop offset="100%" stop-color="${bgColor}" />
    </linearGradient>
  </defs>`;

  // 2. Generate heavy noise lines (12 lines crossing background)
  let noiseLines = '';
  const strokeColors = ['#94a3b8', '#64748b', '#93c5fd', '#a7f3d0', '#fde68a', '#cbd5e1'];
  for (let i = 0; i < 12; i++) {
    const x1 = Math.floor(Math.random() * width);
    const y1 = Math.floor(Math.random() * height);
    const x2 = Math.floor(Math.random() * width);
    const y2 = Math.floor(Math.random() * height);
    const stroke = strokeColors[Math.floor(Math.random() * strokeColors.length)];
    const strokeWidth = (Math.random() * 2 + 0.8).toFixed(1);
    const opacity = (Math.random() * 0.5 + 0.3).toFixed(2);
    noiseLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${strokeWidth}" opacity="${opacity}"/>`;
  }

  // 3. Generate 2-3 thick wavy cubic bezier curves passing through characters to break OCR OCR-contour detection
  let wavyPaths = '';
  for (let p = 0; p < 3; p++) {
    const startY = Math.floor(Math.random() * (height - 15)) + 10;
    const endY = Math.floor(Math.random() * (height - 15)) + 10;
    const cp1x = Math.floor(width * 0.33);
    const cp1y = Math.floor(Math.random() * height);
    const cp2x = Math.floor(width * 0.66);
    const cp2y = Math.floor(Math.random() * height);
    const pathColor = ['#1e40af', '#0f766e', '#b45309', '#374151', '#4338ca'][Math.floor(Math.random() * 5)];
    const strokeWidth = (Math.random() * 1.8 + 1.2).toFixed(1);
    wavyPaths += `<path d="M 0 ${startY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${width} ${endY}" fill="none" stroke="${pathColor}" stroke-width="${strokeWidth}" opacity="0.65"/>`;
  }

  // 4. Dense salt-and-pepper noise dots (80 dots)
  let noiseDots = '';
  for (let i = 0; i < 80; i++) {
    const cx = Math.floor(Math.random() * width);
    const cy = Math.floor(Math.random() * height);
    const r = (Math.random() * 1.8 + 0.5).toFixed(1);
    const dotColor = ['#475569', '#334155', '#1e293b', '#64748b'][Math.floor(Math.random() * 4)];
    const opacity = (Math.random() * 0.6 + 0.2).toFixed(2);
    noiseDots += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${dotColor}" opacity="${opacity}"/>`;
  }

  // 5. Render distorted, rotated, scaled characters
  const charColors = ['#0f172a', '#1e3a8a', '#064e3b', '#7c2d12', '#4c1d95', '#111827'];
  const fontFamilies = ['Arial, sans-serif', 'Georgia, serif', 'Courier New, monospace', 'Trebuchet MS, sans-serif'];
  let textSvg = '';
  const charWidth = width / (text.length + 0.8);

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const x = (i + 0.6) * charWidth + Math.floor(Math.random() * 4 - 2);
    const y = 40 + Math.floor(Math.random() * 10 - 5);
    const angle = Math.floor(Math.random() * 60 - 30); // Rotate -30° to +30°
    const scale = (Math.random() * 0.3 + 0.95).toFixed(2);
    const color = charColors[Math.floor(Math.random() * charColors.length)];
    const fontFamily = fontFamilies[Math.floor(Math.random() * fontFamilies.length)];
    const fontSize = Math.floor(Math.random() * 6 + 26); // 26px to 32px

    textSvg += `<text x="${x}" y="${y}" font-family="${fontFamily}" font-weight="900" font-size="${fontSize}" fill="${color}" transform="rotate(${angle}, ${x}, ${y}) scale(${scale})" letter-spacing="3">${char}</text>`;
  }

  // 6. Overlapping strike-through disturbance line
  const strikeY = Math.floor(height / 2 + Math.random() * 10 - 5);
  const strikeLine = `<line x1="5" y1="${strikeY}" x2="${width - 5}" y2="${height - strikeY}" stroke="#dc2626" stroke-width="1.8" opacity="0.55" stroke-dasharray="8 4"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${gradient}
    <rect width="100%" height="100%" fill="url(#${gradId})" rx="8"/>
    ${noiseLines}
    ${noiseDots}
    ${wavyPaths}
    ${textSvg}
    ${strikeLine}
  </svg>`;

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

function createCaptchaToken(text) {
  const expiresAt = Date.now() + CAPTCHA_EXPIRY_MS;
  const dataToHash = `${text.toUpperCase()}:${expiresAt}`;
  const hmac = crypto.createHmac('sha256', CAPTCHA_SECRET).update(dataToHash).digest('hex');
  return `${expiresAt}.${hmac}`;
}

function verifyCaptchaToken(token, answer) {
  if (!token || !answer) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [expiresAtStr, hash] = parts;
  const expiresAt = parseInt(expiresAtStr, 10);
  if (isNaN(expiresAt) || Date.now() > expiresAt) {
    return false; // Token expired
  }

  const dataToHash = `${answer.trim().toUpperCase()}:${expiresAt}`;
  const expectedHash = crypto.createHmac('sha256', CAPTCHA_SECRET).update(dataToHash).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(expectedHash));
}

function checkRateLimit(ip, limit = 10, windowMs = 15 * 60 * 1000) {
  const now = Date.now();
  const timestamps = (ipRateLimits.get(ip) || []).filter(ts => now - ts < windowMs);
  if (timestamps.length >= limit) {
    return false; // Rate limit exceeded
  }
  timestamps.push(now);
  ipRateLimits.set(ip, timestamps);
  return true;
}

module.exports = {
  generateCaptchaText,
  generateCaptchaSvg,
  createCaptchaToken,
  verifyCaptchaToken,
  checkRateLimit
};
