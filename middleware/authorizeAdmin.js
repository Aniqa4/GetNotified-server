const authorizeAdmin = (req, res, next) => {
  // Ensure user is authenticated first
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required" });
  }

  // Check if user is admin
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin privileges required" });
  }

  next();
};

module.exports = authorizeAdmin;
