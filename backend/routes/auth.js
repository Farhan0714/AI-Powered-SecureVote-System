const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

const User = require('../models/User');
const Otp = require('../models/Otp');
const { generateOtp, otpExpiry } = require('../utils/otp');
const { sendOtpEmail } = require('../utils/email');
const { signToken, sendTokenCookie } = require('../utils/token');
const { protect } = require('../middleware/auth');
const { generateCaptchaText, generateCaptchaSvg, createCaptchaToken } = require('../utils/captcha');
const { verifyCaptchaAndHoneypot } = require('../middleware/captcha');

const { generateBase32Secret, generateOtpauthUrl, generateQrCode, verifyTotpToken, generateTotpToken } = require('../utils/totp');

router.get('/captcha', (req, res) => {
  const text = generateCaptchaText(6);
  const captchaSvg = generateCaptchaSvg(text);
  const captchaToken = createCaptchaToken(text);
  res.json({
    success: true,
    captchaImage: captchaSvg,
    captchaToken
  });
});

router.post('/signup/request-otp', verifyCaptchaAndHoneypot, async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password || password.length < 6) {
      return res.status(400).json({ success: false, message: 'Valid username, email, and password (6+ chars) are required.' });
    }
    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Username or email already registered.' });
    }

    const otp = generateOtp();
    await Otp.create({
      email,
      otp,
      purpose: 'signup',
      expiresAt: otpExpiry(10)
    });

    await sendOtpEmail(email, otp, username, 'signup');

    res.json({
      success: true,
      message: 'OTP sent to your email.'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/signup/setup-mfa', async (req, res) => {
  try {
    const { email, otp, username } = req.body;
    const record = await Otp.findOne({ email, purpose: 'signup', otp }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: 'Invalid or expired Email OTP.' });

    const secret = generateBase32Secret(16);
    const otpauthUrl = generateOtpauthUrl(secret, username || email, 'SecureVote');
    const qrCode = await generateQrCode(otpauthUrl);
    const activeCode = generateTotpToken(secret);

    console.log(`\n==================================================`);
    console.log(`🔑 [DEV TOTP CONSOLE] Account Signup MFA Setup for: ${username || email}`);
    console.log(`🔐 Secret Key: ${secret}`);
    console.log(`📱 Active 6-digit Authenticator App Code: ${activeCode}`);
    console.log(`==================================================\n`);

    res.json({
      success: true,
      message: 'Email OTP verified. Please scan the QR Code using Google Authenticator or Microsoft Authenticator app.',
      secret,
      qrCode
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/signup/verify', async (req, res) => {
  try {
    const { username, email, password, otp, totpSecret, totpToken } = req.body;
    const record = await Otp.findOne({ email, purpose: 'signup', otp }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: 'Invalid or expired Email OTP.' });

    if (!totpSecret || !totpToken) {
      return res.status(400).json({ success: false, message: 'Authenticator App TOTP secret and 6-digit code are required.' });
    }

    const isValidTotp = verifyTotpToken(totpToken, totpSecret);
    if (!isValidTotp) {
      const activeCode = generateTotpToken(totpSecret);
      console.log(`❌ Invalid TOTP attempt for ${username}. Active 6-digit TOTP code is: ${activeCode}`);
      return res.status(400).json({ success: false, message: 'Invalid Authenticator App 6-digit code. Please check your Google or Microsoft Authenticator app.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      email,
      passwordHash,
      role: 'user',
      totpSecret,
      totpEnabled: true
    });
    await Otp.deleteMany({ email, purpose: 'signup' });

    const token = signToken(user._id, user.role);
    sendTokenCookie(res, token);
    res.status(201).json({
      success: true,
      message: 'Account created and Authenticator App MFA enabled successfully.',
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { username, password, totpToken } = req.body;
    const user = await User.findOne({ username });
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    if (user.totpEnabled && user.totpSecret) {
      const activeDevCode = generateTotpToken(user.totpSecret);
      console.log(`🔑 [DEV TOTP LOG] User ${username} login requires Authenticator TOTP. Active code: ${activeDevCode}`);

      if (!totpToken) {
        return res.json({
          success: true,
          mfaRequired: true,
          message: 'Google or Microsoft Authenticator 6-digit code required to complete login.'
        });
      }

      const isValidMfa = verifyTotpToken(totpToken, user.totpSecret);
      if (!isValidMfa) {
        return res.status(401).json({ success: false, message: 'Invalid Authenticator App code. Please enter the current 6-digit code.' });
      }
    }

    const token = signToken(user._id, user.role);
    sendTokenCookie(res, token);
    res.json({
      success: true,
      token,
      user: { id: user._id, username: user.username, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logged out.' });
});

router.get('/me', protect, (req, res) => {
  res.json({ success: true, user: req.user });
});

router.post('/forgot-password/send-otp', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: 'No account found with that email.' });
    const otp = generateOtp();
    await Otp.create({ email, otp, purpose: 'forgot_password', expiresAt: otpExpiry(10) });
    await sendOtpEmail(email, otp, user.username, 'forgot_password');
    res.json({ success: true, message: 'OTP sent to your registered email.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/forgot-password/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    const record = await Otp.findOne({ email, purpose: 'forgot_password', otp }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });
    record.verified = true;
    await record.save();
    res.json({ success: true, message: 'OTP verified. You may now reset your password.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/forgot-password/reset', async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    const verifiedOtp = await Otp.findOne({ email, purpose: 'forgot_password', verified: true }).sort({ createdAt: -1 });
    if (!verifiedOtp) return res.status(400).json({ success: false, message: 'OTP not verified. Please verify first.' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    await Otp.deleteMany({ email, purpose: 'forgot_password' });
    res.json({ success: true, message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
