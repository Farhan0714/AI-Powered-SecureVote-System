const { verifyCaptchaToken, checkRateLimit } = require('../utils/captcha');

function verifyCaptchaAndHoneypot(req, res, next) {
  // 1. Honeypot check
  const honeypot = req.body.botCheck || req.body.hp_field || req.body.website_url_hp;
  if (honeypot && honeypot.trim() !== '') {
    return res.status(400).json({
      success: false,
      message: 'Automated robot or bot registration detected.'
    });
  }

  // 2. IP Rate limit check
  const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1';
  if (!checkRateLimit(clientIp, 12, 15 * 60 * 1000)) {
    return res.status(429).json({
      success: false,
      message: 'Too many requests from this IP. Please wait a few minutes before trying again.'
    });
  }

  // 3. CAPTCHA verification check
  const { captchaToken, captchaAnswer } = req.body;
  if (!captchaToken || !captchaAnswer) {
    return res.status(400).json({
      success: false,
      message: 'CAPTCHA verification is required to prevent automated registration.'
    });
  }

  const isValid = verifyCaptchaToken(captchaToken, captchaAnswer);
  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: 'Incorrect or expired CAPTCHA code. Please enter the code shown in the image.'
    });
  }

  next();
}

module.exports = {
  verifyCaptchaAndHoneypot
};
