const jwt = require("jsonwebtoken");

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1]; // Get token from "Bearer token"

  if (token) {
    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
      if (!err) {
        req.user = user; // If token is valid, attach user to req
      }
      // If token is invalid, just continue without user
      next();
    });
  } else {
    // No token provided, continue as guest
    next();
  }
};

module.exports = optionalAuth;
