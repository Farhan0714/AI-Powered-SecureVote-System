const ApprovedUser = require('../models/ApprovedUser');

function generateUniqueCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

async function generateUnusedCode() {
  let code, exists = true;
  while (exists) {
    code = generateUniqueCode();
    exists = await ApprovedUser.exists({ uniqueCode: code });
  }
  return code;
}

module.exports = {
  generateUniqueCode,
  generateUnusedCode
};
