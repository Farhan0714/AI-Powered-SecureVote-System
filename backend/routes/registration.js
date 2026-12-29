const express = require('express');
const multer = require('multer');
const router = express.Router();

const Registration = require('../models/Registration');
const Otp = require('../models/Otp');
const { generateOtp, otpExpiry } = require('../utils/otp');
const { sendOtpEmail } = require('../utils/email');
const { protect } = require('../middleware/auth');
const { verifyCaptchaAndHoneypot } = require('../middleware/captcha');

const { generateBase32Secret, generateOtpauthUrl, generateQrCode, verifyTotpToken, generateTotpToken } = require('../utils/totp');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/setup-mfa', protect, async (req, res) => {
  try {
    let secret = req.user.totpSecret;
    if (!secret) {
      secret = generateBase32Secret(16);
      req.user.totpSecret = secret;
      await req.user.save();
    }
    const otpauthUrl = generateOtpauthUrl(secret, req.user.username || req.user.email, 'SecureVote');
    const qrCode = await generateQrCode(otpauthUrl);
    const activeCode = generateTotpToken(secret);

    console.log(`\n==================================================`);
    console.log(`🔑 [DEV TOTP CONSOLE] Voter Registration MFA QR Code for: ${req.user.username}`);
    console.log(`🔐 Secret Key: ${secret}`);
    console.log(`📱 Active 6-digit Authenticator App Code: ${activeCode}`);
    console.log(`==================================================\n`);

    res.json({
      success: true,
      hasMfa: !!req.user.totpEnabled,
      secret,
      qrCode
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/request-otp', protect, (req, res, next) => {
  // If captcha credentials are provided, run captcha verification; otherwise user is already authenticated via session
  if (req.body.captchaToken || req.body.captchaAnswer) {
    return verifyCaptchaAndHoneypot(req, res, next);
  }
  next();
}, async (req, res) => {
  try {
    const { email } = req.body;
    const targetEmail = email || req.user.email;

    const otp = generateOtp();

    await Otp.create({
      email: targetEmail,
      otp,
      purpose: 'registration',
      expiresAt: otpExpiry(10)
    });

    await sendOtpEmail(targetEmail, otp, req.user.username, 'registration');

    res.json({
      success: true,
      message: 'OTP sent to your email.'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/submit', protect, upload.fields([
  { name: 'identityProof', maxCount: 1 },
  { name: 'livePhoto', maxCount: 1 }
]), async (req, res) => {
  try {
    const { name, fatherName, motherName, address, phone, age, voterId, regEmail, otp, totpToken } = req.body;

    if (!phone || !/^\d{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ success: false, message: 'Phone number must be strictly 10 digits (no less and no more).' });
    }

    const record = await Otp.findOne({ email: regEmail, purpose: 'registration', otp }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: 'Invalid or expired Email OTP.' });

    if (!totpToken) {
      return res.status(400).json({ success: false, message: 'Google or Microsoft Authenticator 6-digit code is required.' });
    }

    const secretToUse = req.user.totpSecret || req.body.totpSecret;
    if (!secretToUse) {
      return res.status(400).json({ success: false, message: 'Authenticator App MFA setup is required.' });
    }

    const isValidTotp = verifyTotpToken(totpToken, secretToUse);
    if (!isValidTotp) {
      const activeCode = generateTotpToken(secretToUse);
      console.log(`❌ Invalid Voter Registration TOTP code for ${req.user.username}. Active code: ${activeCode}`);
      return res.status(400).json({ success: false, message: 'Invalid Authenticator App code. Please enter the current 6-digit code from Google or Microsoft Authenticator.' });
    }

    if (!req.user.totpSecret || !req.user.totpEnabled) {
      req.user.totpSecret = secretToUse;
      req.user.totpEnabled = true;
      await req.user.save();
    }

    const ApprovedUser = require('../models/ApprovedUser');

    const voterIdTrimmed = voterId ? voterId.trim() : '';
    const existingApprovedVoterId = await ApprovedUser.findOne({ voterId: voterIdTrimmed });
    if (existingApprovedVoterId) {
      return res.status(400).json({ success: false, message: 'This Voter ID is already registered to an approved voter.' });
    }

    const existingPendingVoterId = await Registration.findOne({ voterId: voterIdTrimmed, status: 'pending' });
    if (existingPendingVoterId) {
      return res.status(400).json({ success: false, message: 'An application with this Voter ID is already pending review.' });
    }

    const existingPending = await Registration.findOne({ account: req.user._id, status: 'pending' });
    if (existingPending) {
      return res.status(409).json({ success: false, message: `You already have a pending ${existingPending.type} application.` });
    }

    const existingApproved = await ApprovedUser.findOne({ account: req.user._id });
    if (existingApproved) {
      return res.status(409).json({ success: false, message: 'You are already an approved voter. Use the Correction form to request updates.' });
    }

    let faceDescriptor = undefined;
    if (req.body.faceDescriptor) {
      try {
        faceDescriptor = typeof req.body.faceDescriptor === 'string' ? JSON.parse(req.body.faceDescriptor) : req.body.faceDescriptor;
      } catch (e) {
        console.error('Error parsing faceDescriptor:', e);
      }
    }

    const rawProofType = req.body.identityProofType;
    const resolvedProofType = (Array.isArray(rawProofType) ? rawProofType[0] : rawProofType) || 'Existing Govt. approved Voter ID (Recommended)';

    const registration = await Registration.create({
      account: req.user._id,
      name, fatherName, motherName, address, phone, age, voterId, regEmail,
      type: 'new',
      identityProofType: String(resolvedProofType),
      identityProof: req.files?.identityProof?.[0]
        ? { data: req.files.identityProof[0].buffer, contentType: req.files.identityProof[0].mimetype }
        : undefined,
      livePhoto: req.files?.livePhoto?.[0]
        ? { data: req.files.livePhoto[0].buffer, contentType: req.files.livePhoto[0].mimetype }
        : undefined,
      faceDescriptor,
      livenessVerified: req.body.livenessVerified === 'true'
    });
    await Otp.deleteMany({ email: regEmail, purpose: 'registration' });

    res.status(201).json({ success: true, message: 'Registration submitted for admin approval.', registrationId: registration._id });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.get('/mine', protect, async (req, res) => {
  try {
    const registration = await Registration.findOne({ account: req.user._id }).sort({ createdAt: -1 }).select('-livePhoto -identityProof');
    const ApprovedUser = require('../models/ApprovedUser');
    const VotingPhase = require('../models/VotingPhase');
    const approvedUserDoc = await ApprovedUser.findOne({ account: req.user._id }).select('-livePhoto');
    
    let approvedUser = approvedUserDoc ? approvedUserDoc.toObject() : null;
    if (approvedUser) {
      const phase = await VotingPhase.findOne();
      const todayStr = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD
      const isElectionDay = phase?.electionDate ? phase.electionDate === todayStr : !!phase?.isActive;
      if (!phase?.showUniqueCodeToVoters || !isElectionDay) {
        delete approvedUser.uniqueCode;
      }
    }

    res.json({ success: true, registration, approvedUser });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/correct', protect, upload.fields([
  { name: 'identityProof', maxCount: 1 },
  { name: 'livePhoto', maxCount: 1 }
]), async (req, res) => {
  try {
    const { name, fatherName, motherName, address, phone, age, voterId, regEmail, otp } = req.body;

    if (phone && !/^\d{10}$/.test(String(phone).trim())) {
      return res.status(400).json({ success: false, message: 'Phone number must be strictly 10 digits (no less and no more).' });
    }

    const record = await Otp.findOne({ email: regEmail, purpose: 'registration' }).sort({ createdAt: -1 });
    if (!record) return res.status(400).json({ success: false, message: 'Invalid or expired OTP.' });

    const ApprovedUser = require('../models/ApprovedUser');
    const approved = await ApprovedUser.findOne({ account: req.user._id });
    if (!approved) {
      return res.status(400).json({ success: false, message: 'You must be an approved voter to request corrections.' });
    }

    const pending = await Registration.findOne({ account: req.user._id, status: 'pending' });
    if (pending) {
      return res.status(409).json({ success: false, message: `You already have a pending ${pending.type} application.` });
    }

    const voterIdTrimmed = voterId ? voterId.trim() : '';

    const existingApprovedVoterId = await ApprovedUser.findOne({ voterId: voterIdTrimmed, account: { $ne: req.user._id } });
    if (existingApprovedVoterId) {
      return res.status(400).json({ success: false, message: 'This Voter ID is already registered to another approved voter.' });
    }

    const existingPendingVoterId = await Registration.findOne({ voterId: voterIdTrimmed, status: 'pending', account: { $ne: req.user._id } });
    if (existingPendingVoterId) {
      return res.status(400).json({ success: false, message: 'An application with this Voter ID is already pending review.' });
    }

    if (!req.files?.identityProof?.[0]) {
      return res.status(400).json({
        success: false,
        message: 'A supporting identity proof document is required to submit a correction request.'
      });
    }

    let fieldsToUpdate = [];
    if (req.body.fieldsToUpdate) {
      try {
        fieldsToUpdate = typeof req.body.fieldsToUpdate === 'string' ? JSON.parse(req.body.fieldsToUpdate) : req.body.fieldsToUpdate;
      } catch (e) {
        fieldsToUpdate = [req.body.fieldsToUpdate];
      }
    }

    let faceDescriptor = undefined;
    if (req.body.faceDescriptor) {
      try {
        faceDescriptor = typeof req.body.faceDescriptor === 'string' ? JSON.parse(req.body.faceDescriptor) : req.body.faceDescriptor;
      } catch (e) {
        console.error('Error parsing faceDescriptor:', e);
      }
    }

    const rawCorrectionProofType = req.body.identityProofType;
    const resolvedCorrectionProofType = (Array.isArray(rawCorrectionProofType) ? rawCorrectionProofType[0] : rawCorrectionProofType) || 'Existing Govt. approved Voter ID (Recommended)';

    const registration = await Registration.create({
      account: req.user._id,
      name, fatherName, motherName, address, phone, age, voterId, regEmail,
      type: 'correction',
      fieldsToUpdate,
      identityProofType: String(resolvedCorrectionProofType),
      identityProof: { data: req.files.identityProof[0].buffer, contentType: req.files.identityProof[0].mimetype },
      livePhoto: req.files?.livePhoto?.[0]
        ? { data: req.files.livePhoto[0].buffer, contentType: req.files.livePhoto[0].mimetype }
        : undefined,
      faceDescriptor,
      livenessVerified: req.body.livenessVerified === 'true'
    });
    await Otp.deleteMany({ email: regEmail, purpose: 'registration' });

    res.status(201).json({ success: true, message: 'Correction request submitted for admin review.', registrationId: registration._id });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/delete', protect, async (req, res) => {
  try {
    const { reasonForDeletion, reasonDetails } = req.body;
    if (!reasonForDeletion) {
      return res.status(400).json({ success: false, message: 'Reason for deletion is required.' });
    }

    const ApprovedUser = require('../models/ApprovedUser');
    const approved = await ApprovedUser.findOne({ account: req.user._id });
    if (!approved) {
      return res.status(400).json({ success: false, message: 'You must be an approved voter to request deletion.' });
    }

    const pending = await Registration.findOne({ account: req.user._id, status: 'pending' });
    if (pending) {
      return res.status(409).json({ success: false, message: `You already have a pending ${pending.type} application.` });
    }

    const registration = await Registration.create({
      account: req.user._id,
      name: approved.name,
      fatherName: approved.fatherName,
      motherName: approved.motherName,
      address: approved.address,
      phone: approved.phone,
      age: approved.age,
      voterId: approved.voterId,
      regEmail: req.user.email,
      type: 'deletion',
      reasonForDeletion: `${reasonForDeletion}${reasonDetails ? `: ${reasonDetails}` : ''}`,
      status: 'pending'
    });

    res.status(201).json({ success: true, message: 'Deletion request submitted for admin review.', registrationId: registration._id });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
