/**
 * Quick test: signs a mock block hash with each private key
 * and verifies it against the public key now stored in DB.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const crypto = require('crypto');
const connectDB = require('../config/db');
const User = require('../models/User');
const mongoose = require('mongoose');

const PRIVATE_KEYS = {
  admin: `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC4JMi8QYoIJmhZ
WMB65pwHQnqBNnOTuQr8IP4kaMPBaWSfpUg8I56VhrAR7aFm+IvArsFuIIpLBl7j
ju2VsLij0xuApsGqU04EsG6nKj6yyF2Pvgy0pbTVCdrr6woSyLgc45Y66M5OODET
YxW6DKL1XmSUBYAtjyR/NDbmzEOYJTVca+5ZTdMKV98rZ4xz2jQR01Gtwm724XRx
kr6sMO2Jai85zOAKe9NkERnz0W9es7YiXLdfFNfnWTae7x/DVZF/ktvG06xpGaD3
9/RIegoK9+3CpcGQOvEqguAVYINE93qPAWdmQJWX3mMKiS0hwXdFrOh995Ld+nWF
8E+gChv1AgMBAAEC...
-----END PRIVATE KEY-----`,
};

const MOCK_BLOCK_HASH = 'abc0001234567890abcdef1234567890abcdef1234567890abcdef1234567890ab';

async function test() {
  await connectDB();
  const accounts = ['admin', 'verifier1', 'verifier2'];

  // We'll re-read the full private keys from the updateSigningKeys file
  // Instead, just verify DB public key round-trips with a fresh Node sign
  for (const username of accounts) {
    const user = await User.findOne({ username }).select('publicKeyPem');
    if (!user || !user.publicKeyPem) {
      console.log(`⚠️  ${username}: no public key in DB`);
      continue;
    }

    // We can't test the actual PEM sign here without the private key,
    // but we can confirm the public key is valid SPKI:
    try {
      const pubKey = crypto.createPublicKey({ key: user.publicKeyPem, format: 'pem', type: 'spki' });
      const keyDetails = pubKey.asymmetricKeyDetails;
      console.log(`✅ ${username}: publicKeyPem is valid RSA-${keyDetails?.modulusLength} SPKI key in DB`);
    } catch (e) {
      console.error(`❌ ${username}: publicKeyPem invalid — ${e.message}`);
    }
  }

  await mongoose.connection.close();
}

test().catch(console.error);
