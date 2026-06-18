const TokenBlacklist = require("../models/tokenBlacklist");

const add = async (jti, exp) => {
  try {
    await TokenBlacklist.create({ jti, expiresAt: new Date(exp * 1000) });
  } catch (error) {
    if (error.code !== 11000) console.error("Blacklist add error:", error);
  }
};

const has = async (jti) => {
  const entry = await TokenBlacklist.findOne({ jti });
  return !!entry;
};

module.exports = { add, has };
