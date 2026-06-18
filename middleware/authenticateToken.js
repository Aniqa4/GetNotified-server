const jwt = require("jsonwebtoken");
const { has: isBlacklisted } = require("../utils/tokenBlacklist");

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  let user;
  try {
    user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(403).json({ message: "Invalid or expired token" });
  }

  try {
    if (await isBlacklisted(user.jti)) {
      return res.status(401).json({ message: "Token has been revoked. Please sign in again." });
    }
  } catch {
    return res.status(500).json({ message: "Authentication error" });
  }

  req.user = user;
  next();
};

module.exports = authenticateToken;
