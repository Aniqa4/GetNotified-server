const crypto = require("crypto");
const User = require("../models/users");
const RefreshToken = require("../models/refreshTokens");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const { add: blacklistToken } = require("../utils/tokenBlacklist");
const { sendVerificationEmail, sendPasswordResetEmail } = require("../utils/emailService");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const REFRESH_TOKEN_EXPIRY_DAYS = 30;

// ─── Token helpers ────────────────────────────────────────────────────────────

const generateAccessToken = (userId, email, role) => {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { userId, email, role, jti },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );
  return { token, jti };
};

const createRefreshToken = async (userId, userAgent = "", ip = "") => {
  const raw = crypto.randomBytes(64).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(raw).digest("hex");
  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRY_DAYS * 24 * 60 * 60 * 1000
  );
  await RefreshToken.create({ userId, tokenHash, expiresAt, userAgent, ip });
  return raw;
};

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// ─── Validation ───────────────────────────────────────────────────────────────

const validatePassword = (password) => {
  if (password.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
  if (!/[0-9]/.test(password)) return "Password must contain at least one number";
  return null;
};

// ─── Sign Up ──────────────────────────────────────────────────────────────────

const signUp = async (req, res) => {
  try {
    const { name, email, password, confirmPassword, phone, address } = req.body;

    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({ message: "Name, email, and password are required" });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }
    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ message: passwordError });

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: "Email already registered. Please sign in." });
    }

    const rawVerificationToken = crypto.randomBytes(32).toString("hex");

    const newUser = new User({
      name,
      email,
      password,
      phone: phone || "",
      address: address || "",
      emailVerificationToken: hashToken(rawVerificationToken),
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      isEmailVerified: false,
    });
    await newUser.save();

    // Fire-and-forget — don't block the response on email delivery
    sendVerificationEmail(newUser.email, newUser.name, rawVerificationToken).catch((err) =>
      console.error("[Email] Verification send failed:", err.message)
    );

    const { token: accessToken } = generateAccessToken(newUser._id, newUser.email, newUser.role);
    const refreshToken = await createRefreshToken(
      newUser._id,
      req.headers["user-agent"] || "",
      req.ip
    );

    res.status(201).json({
      message: "Registered successfully. Please check your email to verify your account.",
      accessToken,
      refreshToken,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        isEmailVerified: newUser.isEmailVerified,
        profilePicture: newUser.profilePicture,
      },
    });
  } catch (error) {
    console.error("Sign Up Error:", error);
    res.status(500).json({ message: "Server error during sign up" });
  }
};

// ─── Sign In ──────────────────────────────────────────────────────────────────

const signIn = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    // Generic message prevents user enumeration
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (user.authProvider === "google" && !user.password) {
      return res.status(400).json({
        message: "This account uses Google sign-in. Please sign in with Google.",
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        message: "Please verify your email before logging in. Check your inbox or request a new verification link.",
      });
    }

    const { token: accessToken } = generateAccessToken(user._id, user.email, user.role);
    const refreshToken = await createRefreshToken(
      user._id,
      req.headers["user-agent"] || "",
      req.ip
    );

    res.status(200).json({
      message: "Sign in successful",
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error("Sign In Error:", error);
    res.status(500).json({ message: "Server error during sign in" });
  }
};

// ─── Google Sign In / Sign Up ─────────────────────────────────────────────────

const googleSignUp = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ message: "Google token is required" });

    const ticket = await googleClient.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload) return res.status(400).json({ message: "Invalid Google token" });

    const { sub: googleId, email, name, picture } = payload;

    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        user.authProvider = "google";
      }
      if (picture && !user.profilePicture) user.profilePicture = picture;
      // Google already verified this email
      if (!user.isEmailVerified) user.isEmailVerified = true;
      await user.save();
    } else {
      user = await User.create({
        name: name || email.split("@")[0],
        email,
        googleId,
        authProvider: "google",
        profilePicture: picture || "",
        isEmailVerified: true,
      });
    }

    const { token: accessToken } = generateAccessToken(user._id, user.email, user.role);
    const refreshToken = await createRefreshToken(
      user._id,
      req.headers["user-agent"] || "",
      req.ip
    );

    return res.status(200).json({
      message: "Google sign in successful",
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error("Google signup error:", error);
    return res.status(500).json({ message: "Server error during Google sign in" });
  }
};

// ─── Refresh Access Token ─────────────────────────────────────────────────────

const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token is required" });
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await RefreshToken.findOne({ tokenHash });

    if (!stored || stored.expiresAt < new Date()) {
      if (stored) await stored.deleteOne();
      return res.status(401).json({ message: "Invalid or expired refresh token. Please sign in again." });
    }

    const user = await User.findById(stored.userId);
    if (!user) {
      await stored.deleteOne();
      return res.status(401).json({ message: "User no longer exists" });
    }

    // Rotate: delete old token, issue a fresh pair
    await stored.deleteOne();
    const newRefreshToken = await createRefreshToken(
      user._id,
      req.headers["user-agent"] || "",
      req.ip
    );
    const { token: accessToken } = generateAccessToken(user._id, user.email, user.role);

    res.status(200).json({ accessToken, refreshToken: newRefreshToken });
  } catch (error) {
    console.error("Refresh Token Error:", error);
    res.status(500).json({ message: "Server error refreshing token" });
  }
};

// ─── Logout ───────────────────────────────────────────────────────────────────

const logout = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (req.user?.jti && req.user?.exp) {
      await blacklistToken(req.user.jti, req.user.exp);
    }

    if (refreshToken) {
      const tokenHash = hashToken(refreshToken);
      await RefreshToken.deleteOne({ tokenHash });
    }

    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Logout Error:", error);
    res.status(500).json({ message: "Server error during logout" });
  }
};

// ─── Email Verification ───────────────────────────────────────────────────────

const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;
    if (!token) return res.status(400).json({ message: "Verification token is required" });

    const user = await User.findOne({
      emailVerificationToken: hashToken(token),
      emailVerificationExpires: { $gt: new Date() },
    }).select("+emailVerificationToken +emailVerificationExpires");

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired verification link" });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    res.status(200).json({ message: "Email verified successfully" });
  } catch (error) {
    console.error("Verify Email Error:", error);
    res.status(500).json({ message: "Server error verifying email" });
  }
};

const resendVerification = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.isEmailVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.emailVerificationToken = hashToken(rawToken);
    user.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    sendVerificationEmail(user.email, user.name, rawToken).catch((err) =>
      console.error("[Email] Resend failed:", err.message)
    );

    res.status(200).json({ message: "Verification email resent. Please check your inbox." });
  } catch (error) {
    console.error("Resend Verification Error:", error);
    res.status(500).json({ message: "Server error resending verification" });
  }
};

// ─── Profile ──────────────────────────────────────────────────────────────────

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        profilePicture: user.profilePicture,
        authProvider: user.authProvider,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Get Profile Error:", error);
    res.status(500).json({ message: "Server error fetching profile" });
  }
};

const updateProfile = async (req, res) => {
  try {
    const { name, phone, address, profilePicture } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      {
        ...(name && { name }),
        ...(phone !== undefined && { phone }),
        ...(address !== undefined && { address }),
        ...(profilePicture !== undefined && { profilePicture }),
      },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    res.status(500).json({ message: "Server error updating profile" });
  }
};

// ─── Change Password ──────────────────────────────────────────────────────────

const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({ message: "All password fields are required" });
    }
    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) return res.status(400).json({ message: passwordError });

    const user = await User.findById(req.user.userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user.authProvider === "google" && !user.password) {
      return res.status(400).json({
        message: "Google accounts cannot change password here. Use Google account settings.",
      });
    }

    const isCurrentValid = await user.comparePassword(currentPassword);
    if (!isCurrentValid) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    if (currentPassword === newPassword) {
      return res.status(400).json({ message: "New password must differ from current password" });
    }

    user.password = newPassword;
    await user.save();

    // Invalidate all sessions for security after password change
    await RefreshToken.deleteMany({ userId: user._id });

    res.status(200).json({ message: "Password changed successfully. Please sign in again." });
  } catch (error) {
    console.error("Change Password Error:", error);
    res.status(500).json({ message: "Server error changing password" });
  }
};

// ─── Forgot Password ──────────────────────────────────────────────────────────

const forgotPassword = async (req, res) => {
  try {
    const { email, appType } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    // Always respond with success to prevent user enumeration
    const genericResponse = res.status(200).json({
      message: "If an account with that email exists, a password reset link has been sent.",
    });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return genericResponse;

    // Google-only accounts have no password to reset
    if (user.authProvider === "google" && !user.password) return genericResponse;

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetToken = hashToken(rawToken);
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const baseUrl =
      appType === "admin"
        ? process.env.ADMIN_URL || process.env.CLIENT_URL
        : process.env.CLIENT_URL;
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

    sendPasswordResetEmail(user.email, user.name, rawToken, resetUrl).catch((err) =>
      console.error("[Email] Password reset send failed:", err.message)
    );

    return genericResponse;
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ message: "Server error during password reset request" });
  }
};

// ─── Reset Password ───────────────────────────────────────────────────────────

const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = req.body;

    if (!token) return res.status(400).json({ message: "Reset token is required" });
    if (!password || !confirmPassword) {
      return res.status(400).json({ message: "Password and confirmation are required" });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }
    const passwordError = validatePassword(password);
    if (passwordError) return res.status(400).json({ message: passwordError });

    const user = await User.findOne({
      passwordResetToken: hashToken(token),
      passwordResetExpires: { $gt: new Date() },
    }).select("+passwordResetToken +passwordResetExpires");

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired password reset link" });
    }

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Invalidate all sessions after password reset
    await RefreshToken.deleteMany({ userId: user._id });

    res.status(200).json({ message: "Password reset successfully. Please sign in with your new password." });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ message: "Server error during password reset" });
  }
};

// ─── Admin: User Management ───────────────────────────────────────────────────

const addAdmin = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: "User with this email does not exist" });
    if (user.role === "admin") return res.status(400).json({ message: "User is already an admin" });

    user.role = "admin";
    await user.save();

    res.status(200).json({
      message: "User promoted to admin successfully",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Add Admin Error:", error);
    res.status(500).json({ message: "Server error adding admin" });
  }
};

const removeAdmin = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: "Email is required" });

    if (email.toLowerCase() === req.user.email.toLowerCase()) {
      return res.status(400).json({ message: "You cannot remove your own admin privileges" });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: "User with this email does not exist" });
    if (user.role !== "admin") return res.status(400).json({ message: "User is not an admin" });

    user.role = "user";
    await user.save();

    res.status(200).json({
      message: "Admin privileges removed successfully",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error("Remove Admin Error:", error);
    res.status(500).json({ message: "Server error removing admin" });
  }
};

const listUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.role && ["user", "admin"].includes(req.query.role)) {
      filter.role = req.query.role;
    }
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: "i" } },
        { email: { $regex: req.query.search, $options: "i" } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter, { password: 0, emailVerificationToken: 0, emailVerificationExpires: 0 })
        .sort({ role: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter),
    ]);

    res.status(200).json({
      users,
      pagination: { total, page, pages: Math.ceil(total / limit), limit },
    });
  } catch (error) {
    console.error("List Users Error:", error);
    res.status(500).json({ message: "Server error listing users" });
  }
};

module.exports = {
  signUp,
  signIn,
  googleSignUp,
  refreshAccessToken,
  logout,
  verifyEmail,
  resendVerification,
  getProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
  addAdmin,
  removeAdmin,
  listUsers,
};
