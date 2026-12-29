/**
 * updateSigningKeys.js
 * Derives the public keys from the uploaded private PEM keys and saves them
 * to the correct user accounts in MongoDB so block signing works correctly.
 *
 * Usage: node backend/seed/updateSigningKeys.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const crypto = require('crypto');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

// ── Paste the private key PEM content for each account below ─────────────────

const ADMIN_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC4JMi8QYoIJmhZ
WMB65pwHQnqBNnOTuQr8IP4kaMPBaWSfpUg8I56VhrAR7aFm+IvArsFuIIpLBl7j
ju2VsLij0xuApsGqU04EsG6nKj6yyF2Pvgy0pbTVCdrr6woSyLgc45Y66M5OODET
YxW6DKL1XmSUBYAtjyR/NDbmzEOYJTVca+5ZTdMKV98rZ4xz2jQR01Gtwm724XRx
kr6sMO2Jai85zOAKe9NkERnz0W9es7YiXLdfFNfnWTae7x/DVZF/ktvG06xpGaD3
9/RIegoK9+3CpcGQOvEqguAVYINE93qPAWdmQJWX3mMKiS0hwXdFrOh995Ld+nWF
8E+gChv1AgMBAAECggEAJ3NWACMIZ+uWkoG1pv7t8Y44AaPBSiYsKM0GtZUuTyr9
sEgwPBYjfQRgh07CM/XOtwaZkTbuedlRDe6KjvXP8OUi8MKJHiz/u3hzFGQ0D4hm
pwt/3Fnd7oBQgxeVTmXrL+FAR7mlrVNTjEQ/nN7lMK063g15owkWOBxfIL4lQxxj
vMi7+tMCFHDIIK0ekS3bomUldnR78i3N/KCg6xI5reOfkLybW7DbKvvQ7gF86YHa
5n79NyTKa0ve/MD6HtKWBL5VgdbLC4qSfLIy1rStgQE1Q1J08MIgFroqXuQdvL7J
yhmSpsMb3wBCmzXaHkYh51Rg4WJ1ADTnYn1CtIvd0QKBgQD4YiG17rmdutaZrDwZ
HPI27LodW5XDVYvKJMAGhelBsKtlttK9rHkoXNzVfzih9RcT4GObYM+IYJI3edaN
XaxyP0mKrAWfXvGSDy7eHpNAdre1oSwax+4vKnJ9xy6D5cJezJvgj+ng7BG48Z0Q
Uvcg99qmEnfNeNRCREm4LMMKGQKBgQC9ylsga7D9oMWW01/K/4asfJyQ/1DUBbra
7bxwFIANWr/7dEvhSdBBqakDwk6rK85rrhZlkel/VOxQetr7sjeUQ6mEvMD2Nws9
klubKB1ILShknArV+Xto3v5ujpXUb4/cxo5kLezVZbNPPjWhiEm8nCB08qK+dq6U
xwWzSVTUPQKBgBGQDsYofSN0BJyVGyLDczUDBB3zTeGj+OBwPMu5SEcG0Pe+N6SF
v4NlHZBTEJQTGnCjWyevbr075trZWJxiVUE2zGJry3H7aqVjQXMfQlY6jr7fCJlU
LblUDQhrvxRAeL/vQ85bHrRyvMYQ/4QZ+bNxExrPD32N36RX48aME7ZxAoGBAKqN
hGKYJE9oAOhPP1BfXJj4yoIKzooaNBa1eZeG9KQLn2bK1b245Wt8maQFI0jzbuaZ
ZQsVmq2QlWSlYtC5EPUt8NKWBRm90V4dfjDqVZYc7qWrDJnJPru5WQ/lFoP3VWLj
E+a21pPWdtKJZwyoOwtBinFN8i4S3URZrae2CINJAoGANBN+OHVb2tvHI9+ZJnAM
+rplxRbio5UtD4f9KsFShug0KHdcVnceBPD104amkLQuqodlYlJNzHvVV9xv6tND
Hp9j70GUR7lx/kc4RbB4uCblanmAIU38ety0ip8j3blNOYOwkOaxXQZC6aq+54P9
4Hu5ZLEpIGGyqe5f4Dht9i4=
-----END PRIVATE KEY-----`;

const VERIFIER1_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDDQKe6LOR3Rijr
0SN+uBHrOH3MTFuZipaxalSECY5VT04MqhDaOGuqrCwVyJNgpNZcoaVeuiOQ8Gdx
C66d0cO35kN2KH1U6JO4xeUWQHRs3gysBKbT2jJxWQaqag8r8qeDV3eGzpuYdBo+
P6JOJ2U7tjbdhSgHDQhhULY11vdJ8nH6puGE+fT05lzqI17QC8OBskw4CfEZTdhO
FfsTbhZDb11zXVUjLU7yvdNYFo+/XEZ4ArRIcUwWjeCWgyMOh0RjicWQdpp1gDRa
0b3kkzsJAeNxxyvPrYjDaEHMTcaVIxt+4w4jRlJpHuMlZ4aCXk9i8ClM6nlC221+
E+L6yZgFAgMBAAECggEAGmuRRpv0fj88Iky2ZNs7cXy/aPmcG3apVXBx5zvzyo9k
nEoW5bBkwT9y56+wYY9sgjRNUDgXv/EHzkAqbKiJt0StNDveWbLu6j289fnaxzB0
voISoPARi0zkngKj8upuyFL5lYA3hbWQJ4Qszi5+gEnzup3eALY+wAxP25Eu/Q5Y
jsGI1sCZJpUXkepe5Rm1qe25l+1w06LuTDap1nPlacnv47NwVdQq7vAaXqipeljg
7Q+hEYwMcUPJUqHbvDjY6GoAHPlRC5DFb1nORESnCywQkc61Hcyygr5j2JFg9uT1
BO+Uhd4qOhKOgyMCQnfpR8eYEXvoHNdK6eB+0/qjsQKBgQD4YRgi0ZFSc+MJk4dt
0Ky/2XLo1INWuFES1KMYSCR+TCuWICCSqrhOs4mar6kJ7tRIs3Sft8UWqGZxiMA0
MwAmQ3wgLBpFhvhoFvTwG4snecpjb/o1VWzMOW3xMnIQSXhPtwB4w6sj7GvTF/NM
EfPd5p1ZzOVPsnTrqoKHUfRmPwKBgQDJPkZbJ/5J2Hm8rUWpMItkFhQZq5uY2Lz5
sTGV26JlHB5u06kvq3sZVHqBcMxvrDSGxruhSm8RImXx0B+Wk82jV730oo73JL/j
WxgcA9ZxjuVoSAcxAcOOe2cDnJgd+yDPa9ZNKXzs5HxP+YyNa55ppHt1+ok3Kwii
0UaDIxMYuwKBgDeCw7ksazUpT0mZnj/tzl4GREdDD6N3CC+UNGs93GIZtfgUcBM3
cn+sYomezsG4jds9uEfl83dv5Y1kScigyVzD4l7yXGDDnIru7oknLr+A2bnFkf8P
e4RdJXQtmQ6IzQnL1aAn4vzhXuvLw4Vx0bX7T5l9UJayRK1S619A8sVTAoGBALGK
aVOecu7/NldInn5nP3JrMAx9o2YzQHUg6FgHTrvZFNg9j7Nom897AiEUPKgAys5k
ob/oBRieukWdkWCswOzsSb97cpmDKG8SPLDqidPhd26KrR2FKtuW7wj2rBU3KnkT
8BpfEcGEyk9cH63cVgNpgypQf6HWK2ZJLuYemYhlAoGBANjjHt+i2Vwem9AYVIwx
qb7CJmfQEjTURVPNvYCpSSHAcOEXf8lKALtvvddakTdrdBYtvkz/+aLBx0f+cW8o
xJYGgq0+SrdRG0hYzkEwbn8gSfLb5k3wvQDocbJjl0G25EntTlUrj//UCz47MWiF
WOPPSVUQX4v8MNUFQFkzosRz
-----END PRIVATE KEY-----`;

const VERIFIER2_PRIVATE_KEY = `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCPYssc0jrU5hJg
/rzEd8DLAYwldeZvOmywBT4XFm16VG3sdWlIk1gWoMIVn97/kc37OtB53xjUlynZ
qOoXUuA4E5iPaHmx+k7xusQyBc7cEzcRxjLKnhV4HFzivzVIPj5hXBS4pEeMu66I
8O3Y6mDkazH4fXxZf/81+mx1IcWMCcpQ8W2VhC0YRPRupQAScBZ7yxLEaeDwTzMR
GAepNAwua5uBVlBh+VyC4XVwl5nNljkL4dicFnOb+nVZd+qqkE/GQcSTIHTLszSA
mbWVXltwk3Ya1H/HjqYRxQPPr+jm8wFmx7RRM+/ORurJH8dtQZNbsCbLGWOZBkhp
+SHU2+vTAgMBAAECggEAEuDaW98Uvox+2vpvIXGgQUTg44W/DeH5XBY0new8BHaH
9TFi5+/5Ecb0sXgtGiUOTlzor0MVDS3MkCB8lw7i/+nElQ0Xs2aAwl7pZKn9xF1b
S3chn3+/f+LsGoaQ81lj89mgeMxYXJ/RU60KWRxIHuA7jLtThffOQu3HyIbmcDt0
o7HZ/UMC/hlzEo/N3C8Ln1PQ3M7KxzEZ66HDoTBt15kjMI2w9oUI0Y+R9QFMq5Pc
x7MwA778qsPKYjYrpatS9h9PcbRpSZ+831pPiejnqXZ74XFf/H31v0f2M0RPDd+r
jBDfOehg9fDzBsmXtIJCLAzum9NoKTZW3oktdXl60QKBgQC/9xNKv1TJXViZxtNR
KVRC/7z2KJKSBG43yOu4wprxos37B1UNuIF2C8GyoW+VTd1SLdRWaRjqNWBCB8Qi
Iwfdq9hF38SE5DfarzHviYnReWH4TDb4rZWxmhpG5tcnM8mukY7KcAhHVC1IMKeL
xbcG2MZKLkO4FtBVRiOgYrWFPQKBgQC/N0eHM7XR8g3YRZcV0jyvUUUckgp4GhEC
+VfdH49XgOfu3ruxLlL+EFc3RVabWOt3WK8IWjjXfuq/BLSyhSaFUzWbjEKhTSKq
ro8lobjrmpBU4u5DTYm6+PiahFWXpOs2/epF/Lb0siMFcHA1OSfPwDw93QlzrIDU
rJCnrd/mTwKBgAbiJzDw92tZC4pIFN++KaVVYkM5ZTgTLJiXfcxcPg4YFma/9o7N
ZOcEuOdc3pFt/1epCQooLpqHW3JCsQfAVdHfDZxDz9osDMysp4+9UNHQFnE+2mHE
Z6+8pOCR+nkPZFX8JjCgH8ve+tix1fAvIMcAEuwqCIebWdEU+MYRhAzJAoGBAK+w
4w/e+1iDxyTIDCIIoamUSqQNq4DesnLBF3Ic5V/JGVHpZRtPLQIzkW8/Tmw+L1vh
KDHMdB3Mh3QrprvAi7xE0CSzoyUB8rBQ40X4aihQQ/065SEBxWL+D64pmVtUNKq6
ct8LbC843eTJgs/kTCgewTs2NNEL1vOR+veWUvsRAoGAX5EUj80TSw3UjThCC51t
nA1aB2/CG7k2V+FfrR1CQ/vIzAGKTYGtj36uR1Z9nJRCXoPv8aGrbxpjupqcbiM6
diuNtzBgfFMDtvjS0jDQ2V2gF9cYr0JZuyE851DIwgLOYIIoGQQcnTSm3070585r
UDYMIO+DADdBbJRHpTjRN7c=
-----END PRIVATE KEY-----`;

// ─────────────────────────────────────────────────────────────────────────────

function derivePublicKeyFromPrivate(privateKeyPem) {
  const privateKey = crypto.createPrivateKey(privateKeyPem);
  const publicKey = crypto.createPublicKey(privateKey);
  return publicKey.export({ type: 'spki', format: 'pem' });
}

async function updateKeys() {
  await connectDB();

  const accounts = [
    { username: 'admin',     privateKeyPem: ADMIN_PRIVATE_KEY     },
    { username: 'verifier1', privateKeyPem: VERIFIER1_PRIVATE_KEY },
    { username: 'verifier2', privateKeyPem: VERIFIER2_PRIVATE_KEY },
  ];

  for (const { username, privateKeyPem } of accounts) {
    const publicKeyPem = derivePublicKeyFromPrivate(privateKeyPem);

    // For admin: also store the private key so auto-signing still works
    const updateFields = { publicKeyPem };
    if (username === 'admin') updateFields.privateKeyPem = privateKeyPem;

    const result = await User.findOneAndUpdate(
      { username },
      { $set: updateFields },
      { new: true }
    );

    if (result) {
      console.log(`✅ ${username}: public key updated in DB (derived from provided private key)`);
    } else {
      console.warn(`⚠️  ${username}: user not found in DB — skipping`);
    }
  }

  console.log('\n🎉 All signing keys updated. You can now use the downloaded .pem files to sign blocks.\n');
  await mongoose.connection.close();
  process.exit(0);
}

updateKeys().catch(err => {
  console.error('❌ Update failed:', err.message);
  process.exit(1);
});
