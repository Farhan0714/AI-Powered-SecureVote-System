// SMS OTP module is disabled. All authentication OTPs are dispatched via Email OTP.
async function sendSmsOtp() {
  return true;
}

module.exports = {
  sendSmsOtp
};
