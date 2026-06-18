const jwt = require("jsonwebtoken");
const { has: isBlacklisted } = require("../utils/tokenBlacklist");

const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return next();

  let user;
  try {
    user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return next();
  }

  try {
    if (!(await isBlacklisted(user.jti))) {
      req.user = user;
    }
  } catch {
    // blacklist check failed — treat as unauthenticated
  }

  next();
};

module.exports = optionalAuth;
